'use strict';
/**
 * driving_assist.js - pure, dependency-light driving helpers for Cockpit+:
 *   - evaluateOverspeed(): dynamic speeding alert from Amap visual speed limit + live speed
 *   - evaluateTrafficLightAdvice(): can-I-make-the-green-light verdict (kinematics based)
 *   - evaluateDestEnergy(): remaining fuel/EV range after reaching the navigation destination
 *   - TripTracker: per-trip summary (distance, duration, average consumption) persisted to disk
 *
 * Strict Node 8.16.2 (ES2017): no optional chaining, no ??, zero external dependencies.
 */

const fs = require('fs');
const path = require('path');

function num(v) {
    return (typeof v === 'number' && isFinite(v)) ? v : null;
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function round(n, digits) {
    const f = Math.pow(10, digits || 0);
    return Math.round(n * f) / f;
}

/* ---------------- 1. dynamic overspeed alert ---------------- */
const OVERSPEED_CFG = {
    graceKmh: 3,        // never warn below limit + 3 km/h
    gracePct: 0.05,     // nor below limit + 5 %
    severeKmh: 8,       // hard warning at least +8 km/h
    severePct: 0.12,    // or +12 %
    hysteresisKmh: 1.5, // avoid flickering at the threshold
};

function overspeedThresholds(limitKmh, cfg) {
    const c = cfg || OVERSPEED_CFG;
    const lim = num(limitKmh);
    if (lim === null || lim < 20 || lim > 150) return null;
    return {
        warnKmh: Math.max(c.graceKmh, lim * c.gracePct),
        severeKmh: Math.max(c.severeKmh, lim * c.severePct),
    };
}

/**
 * @param {number} speedKmh current vehicle speed
 * @param {number} limitKmh recognized speed limit (20..150 km/h)
 * @param {number} prevLevel previous returned level (0..2) for hysteresis
 * @returns {{active:boolean, level:0|1|2, overKmh:number, limitKmh:number|null, warnKmh:number, severeKmh:number}}
 */
function evaluateOverspeed(speedKmh, limitKmh, prevLevel, cfg) {
    const c = cfg || OVERSPEED_CFG;
    const v = num(speedKmh);
    const lim = num(limitKmh);
    const th = overspeedThresholds(lim, c);
    if (v === null || v < 0 || th === null) {
        return { active: false, level: 0, overKmh: 0, limitKmh: lim, warnKmh: 0, severeKmh: 0 };
    }
    const over = v - lim;
    let level = over >= th.severeKmh ? 2 : (over >= th.warnKmh ? 1 : 0);
    const prev = prevLevel === 2 ? 2 : (prevLevel === 1 ? 1 : 0);
    if (prev === 2 && over > th.severeKmh - c.hysteresisKmh) level = 2;
    else if (prev >= 1 && over > th.warnKmh - c.hysteresisKmh) level = Math.max(level, 1);
    return {
        active: level > 0,
        level: level,
        overKmh: Math.max(0, round(over, 1)),
        limitKmh: lim,
        warnKmh: th.warnKmh,
        severeKmh: th.severeKmh,
    };
}

/* ---------------- 2. traffic-light passability advice ---------------- */
const TRAFFIC_CFG = {
    rangeM: 350,           // only advise when the stop line is within 350 m
    stoppedKmh: 3.5,       // below this speed treat the car as stationary
    reactionSec: 1.0,      // driver reaction + perception time
    comfortDecel: 3.0,     // comfortable dry-road deceleration (m/s^2)
    clearMarginSec: 1.2,   // safety margin to clear the stop line before green ends
};

/**
 * Decide whether the car can still comfortably pass the upcoming traffic light.
 * seconds is the Amap displayed countdown: for green = time left green, for red = time left red,
 * for amber = time left amber (before red starts).
 *
 * @returns {{active:boolean, state:string, reason:string, tone:string, color:string,
 *            seconds:number|null, distM:number, speedKmh:number, tReachSec:number|null, canStop:boolean|null}}
 */
function evaluateTrafficLightAdvice(input, cfg) {
    const c = Object.assign({}, TRAFFIC_CFG, cfg || {});
    const o = input || {};
    const color = (o.color === 'red' || o.color === 'green' || o.color === 'amber') ? o.color : '';
    if (!color) return { active: false, state: '', reason: '', tone: '', color: '', seconds: null, distM: 0, speedKmh: 0, tReachSec: null, canStop: null };
    const secRaw = num(o.seconds);
    const seconds = (secRaw !== null && secRaw > 0 && secRaw <= 200) ? secRaw : null;
    const spd = num(o.speedKmh);
    const distM = num(o.distM);
    const distInRange = distM !== null && distM >= 0 && distM <= c.rangeM;
    if (!distInRange && !o.allowNoDist) {
        return { active: false, state: '', reason: '', tone: '', color: color, seconds: null, distM: 0, speedKmh: 0, tReachSec: null, canStop: null };
    }
    if (spd === null) {
        return { active: false, state: '', reason: '', tone: '', color: color, seconds: seconds, distM: distInRange ? round(distM, 1) : 0, speedKmh: 0, tReachSec: null, canStop: null };
    }
    const speedKmh = clamp(spd, 0, 260);
    const result = {
        active: true, state: '', reason: '', tone: '', color: color,
        seconds: seconds, distM: distInRange ? round(distM, 1) : 0, speedKmh: round(speedKmh, 1),
        tReachSec: null, canStop: null,
    };
    // Stopped / crawling at the line: only waiting / go advice makes sense.
    if (speedKmh < c.stoppedKmh) {
        if (color === 'green') { result.state = 'go'; result.reason = 'green'; result.tone = 'green'; }
        else if (color === 'red') { result.state = 'wait'; result.reason = 'red'; result.tone = 'red'; }
        else { result.state = 'wait'; result.reason = 'amber'; result.tone = 'amber'; }
        return result;
    }
    if (!distInRange) {
        // Straight-ahead traffic light beyond turn distance: advise from live countdown alone.
        if (color === 'green') {
            if (seconds !== null && seconds <= 3) { result.state = 'caution'; result.reason = 'green_end'; result.tone = 'amber'; }
            else { result.state = 'pass'; result.reason = 'green'; result.tone = 'green'; }
        } else if (color === 'red') {
            if (seconds !== null && seconds <= 3) { result.state = 'upcoming'; result.reason = 'red_soon_green'; result.tone = 'green'; }
            else { result.state = 'stop'; result.reason = 'red'; result.tone = 'red'; }
        } else {
            result.state = 'caution'; result.reason = 'amber'; result.tone = 'amber';
        }
        return result;
    }
    const v = speedKmh / 3.6; // m/s
    const tReach = distM / v;
    // Distance needed to stop comfortably at the stop line: reaction distance + braking distance.
    const stopDist = v * c.reactionSec + (v * v) / (2 * c.comfortDecel);
    const canStop = distM >= stopDist;
    result.tReachSec = round(tReach, 2);
    result.canStop = canStop;

    if (color === 'green') {
        if (seconds === null) {
            result.state = 'pass'; result.reason = 'green'; result.tone = 'green';
            return result;
        }
        if (seconds >= tReach + c.clearMarginSec) {
            // Plenty of green left to cross the stop line with margin.
            result.state = 'pass'; result.reason = 'green'; result.tone = 'green';
        } else if (seconds < tReach) {
            // Light turns red before we reach the line.
            if (canStop) { result.state = 'stop'; result.reason = 'green_end'; result.tone = 'amber'; }
            else { result.state = 'caution'; result.reason = 'green_end'; result.tone = 'amber'; }
        } else {
            // We reach the line in time, but inside the safety margin.
            if (canStop) { result.state = 'caution'; result.reason = 'green_end'; result.tone = 'amber'; }
            else { result.state = 'pass'; result.reason = 'green_last'; result.tone = 'green'; }
        }
        return result;
    }

    if (color === 'red') {
        if (seconds === null) {
            if (canStop) { result.state = 'stop'; result.reason = 'red'; result.tone = 'red'; }
            else { result.state = 'caution'; result.reason = 'red'; result.tone = 'red'; }
            return result;
        }
        if (tReach > seconds + c.clearMarginSec) {
            // By the time we arrive the light will already be green again.
            result.state = 'upcoming'; result.reason = 'red_soon_green'; result.tone = 'green';
            return result;
        }
        if (canStop) { result.state = 'stop'; result.reason = 'red'; result.tone = 'red'; }
        else { result.state = 'caution'; result.reason = 'red'; result.tone = 'red'; }
        return result;
    }

    // amber: seconds counts down to red. Stop whenever a comfortable stop is possible.
    if (canStop) { result.state = 'stop'; result.reason = 'amber'; result.tone = 'amber'; return result; }
    if (seconds === null || tReach <= seconds + 0.3) {
        result.state = 'pass'; result.reason = 'amber_last'; result.tone = 'amber';
    } else {
        result.state = 'caution'; result.reason = 'amber'; result.tone = 'red';
    }
    return result;
}

const TRAFFIC_LABELS = {
    'pass:green': ['GO', '可通过', '可通過'],
    'pass:green_last': ['GO', '可通过', '可通過'],
    'pass:amber_last': ['CAUTION', '黄灯通过', '黃燈通過'],
    'caution:green_end': ['GREEN ENDS', '绿灯将尽', '綠燈將盡'],
    'caution:red': ['BRAKE', '注意制动', '注意制動'],
    'caution:amber': ['CAUTION', '黄灯注意', '黃燈注意'],
    'stop:green_end': ['STOP', '减速停车', '減速停車'],
    'stop:red': ['STOP', '停车等待', '停車等待'],
    'stop:amber': ['STOP', '停车等待', '停車等待'],
    'wait:red': ['WAIT', '等待', '等待'],
    'wait:amber': ['WAIT', '等待', '等待'],
    'go:green': ['GO', '绿灯起步', '綠燈起步'],
    'upcoming:red_soon_green': ['GREEN SOON', '将变绿', '將變綠'],
};

/** Short HUD pill label for a traffic advice verdict in en / zh-CN / zh-TW. */
function trafficAdviceLabel(v, lang) {
    if (!v || !v.active || !v.state) return '';
    const key = v.state + ':' + (v.reason || '');
    const row = TRAFFIC_LABELS[key];
    if (row) {
        if (lang === 'zh-CN') return row[1];
        if (lang === 'zh-TW') return row[2];
        return row[0];
    }
    if (v.tone === 'green') return lang === 'zh-CN' ? '可通过' : (lang === 'zh-TW' ? '可通過' : 'GO');
    if (v.tone === 'amber') return lang === 'zh-CN' ? '注意' : (lang === 'zh-TW' ? '注意' : 'CAUTION');
    return lang === 'zh-CN' ? '停车' : (lang === 'zh-TW' ? '停車' : 'STOP');
}

/* ---------------- 3. destination remaining energy estimate ---------------- */
const DEST_CFG = {
    minRemainM: 300,   // ignore destinations closer than 300 m
    maxKm: 2000,       // reject implausible range / distance values
    tightKm: 10,       // always flag under 10 km left on arrival
    tightPct: 0.12,    // or under 12 % of the remaining route
};

/**
 * @returns {{active:boolean, level:'ok'|'tight'|'short'|'', type:'fuel'|'ev'|'phev'|'',
 *            remainKm:number, rangeKm:number, arriveKm:number, arriveSocPct:number|null, shortKm:number}}
 */
function evaluateDestEnergy(input, cfg) {
    const c = Object.assign({}, DEST_CFG, cfg || {});
    const o = input || {};
    const empty = { active: false, level: '', type: '', remainKm: 0, rangeKm: 0, arriveKm: 0, arriveSocPct: null, shortKm: 0 };
    const remainM = num(o.remainMeters);
    if (remainM === null || remainM < c.minRemainM || remainM > c.maxKm * 1000) return empty;
    const vehicleType = o.vehicleType === 'bev' ? 'bev' : (o.vehicleType === 'phev' ? 'phev' : 'ice');
    const fr = num(o.frangeKm);
    const er = num(o.erangeKm);
    const hasF = fr !== null && fr > 0 && fr <= c.maxKm;
    const hasE = er !== null && er > 0 && er <= c.maxKm;
    let rangeKm = null;
    let type = 'fuel';
    if (vehicleType === 'bev') {
        rangeKm = hasE ? er : null;
        type = 'ev';
    } else if (vehicleType === 'phev') {
        // Both tanks are usable on a PHEV; combine them when both ranges are known.
        if (hasF && hasE) { rangeKm = fr + er; type = 'phev'; }
        else if (hasF) { rangeKm = fr; type = 'fuel'; }
        else if (hasE) { rangeKm = er; type = 'ev'; }
    } else {
        rangeKm = hasF ? fr : null;
        type = 'fuel';
    }
    if (rangeKm === null) return empty;
    const remainKm = remainM / 1000;
    const arriveKm = rangeKm - remainKm;
    let level = 'ok';
    if (arriveKm < 0) level = 'short';
    else if (arriveKm < Math.max(c.tightKm, remainKm * c.tightPct)) level = 'tight';
    let arriveSocPct = null;
    const soc = num(o.soc);
    if (type === 'ev' && soc !== null && soc >= 0 && soc <= 100 && remainKm <= rangeKm) {
        const remainFrac = 1 - (remainKm / rangeKm);
        arriveSocPct = Math.round(clamp(soc * remainFrac, 0, 100));
    }
    return {
        active: true,
        level: level,
        type: type,
        remainKm: round(remainKm, 1),
        rangeKm: round(rangeKm, 1),
        arriveKm: round(arriveKm, 1),
        arriveSocPct: arriveSocPct,
        shortKm: arriveKm < 0 ? round(-arriveKm, 1) : 0,
    };
}

/* ---------------- 4. per-trip summary tracker ---------------- */
class TripTracker {
    constructor(opts) {
        const o = opts || {};
        this.dataDir = o.dataDir || process.cwd();
        this.filePath = o.filePath || path.join(this.dataDir, 'trip_summary.json');
        this.log = o.log || { info: function () {}, warn: function () {} };
        this.lastTrip = null;
        this.current = null;
        this.summaryUntilMs = 0;
        this._lastSampleT = 0;
        this._parkSince = 0;
        this._idleSince = 0;
        this._endedThisTick = false;
        this._load();
    }

    _load() {
        try {
            const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
            if (raw && raw.v === 1 && raw.trip && typeof raw.trip.distKm === 'number' &&
                isFinite(raw.trip.distKm) && raw.trip.distKm >= 0) {
                this.lastTrip = raw.trip;
            }
        } catch (e) { /* first run / unreadable -> no previous trip */ }
    }

    _save() {
        if (!this.lastTrip) return;
        try {
            const tmp = this.filePath + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify({ v: 1, trip: this.lastTrip }));
            fs.renameSync(tmp, this.filePath);
        } catch (e) {
            this.log.warn('trip summary save: ' + (e && e.message ? e.message : e));
        }
    }

    _start(now) {
        this.current = {
            startedAt: now,
            lastMoveAt: now,
            lastT: now,
            distKm: 0,
            fuelL: 0,
            fuelDistKm: 0,
            evKwh: 0,
            evDistKm: 0,
            maxSpeedKmh: 0,
            movingSec: 0,
        };
    }

    _accumulate(t, profile, eff, speed, dt, now) {
        const c = this.current;
        if (!c) return;
        c.lastT = now;
        if (!(dt > 0) || dt > 5) return;
        const engineOn = typeof profile.engineOn === 'boolean' ? profile.engineOn : (num(t.rpm) !== null && t.rpm >= 450);
        if (speed !== null && speed > 0) {
            const dKm = speed * dt / 3600;
            c.distKm += dKm;
            if (speed > 2) c.movingSec += dt;
            if (engineOn) {
                c.fuelDistKm += dKm;
                const lph = num(eff && eff.lPerHour);
                if (lph !== null && lph >= 0) c.fuelL += lph * dt / 3600;
            } else if (typeof engineOn === 'boolean') {
                c.evDistKm += dKm;
                const hv = num(t.hvKw);
                if (hv !== null && hv > 0) c.evKwh += hv * dt / 3600;
            }
            if (speed > c.maxSpeedKmh) c.maxSpeedKmh = speed;
        }
        void now;
    }

    _finish(endAt, endedBy, showSummary, now) {
        const c = this.current;
        this.current = null;
        this._endedThisTick = true;
        if (!c) return;
        if (c.distKm < 0.05) return; // ignore moving a few metres in the driveway
        const endedAt = Math.max(c.startedAt + 1000, Math.min(now, endAt));
        const durationSec = Math.max(1, Math.round((endedAt - c.startedAt) / 1000));
        const avgSpeedKmh = durationSec > 0 ? (c.distKm / (durationSec / 3600)) : 0;
        const fuelL100 = (c.fuelDistKm >= 0.05 && c.fuelL > 0.0005) ? (c.fuelL / c.fuelDistKm * 100) : null;
        const evKmPerKwh = (c.evDistKm >= 0.05 && c.evKwh > 0.002) ? (c.evDistKm / c.evKwh) : null;
        const trip = {
            v: 1,
            startedAt: Math.round(c.startedAt),
            endedAt: Math.round(endedAt),
            durationSec: durationSec,
            distKm: round(c.distKm, 3),
            avgSpeedKmh: Math.round(avgSpeedKmh),
            maxSpeedKmh: Math.round(c.maxSpeedKmh),
            fuelL: round(c.fuelL, 3),
            fuelL100: fuelL100 !== null ? round(fuelL100, 2) : null,
            evKwh: round(c.evKwh, 3),
            evKmPerKwh: evKmPerKwh !== null ? round(evKmPerKwh, 2) : null,
            endedBy: endedBy,
        };
        this.lastTrip = trip;
        this._save();
        if (showSummary) this.summaryUntilMs = now + 15000;
    }

    /**
     * Feed one telemetry sample (called from main tick every 250 ms).
     * @returns {{active:boolean, current:object|null, activeSummary:object|null, ended:boolean}}
     */
    update(input) {
        const o = input || {};
        const t = o.telemetry || {};
        const now = num(o.now) !== null ? o.now : Date.now();
        const profile = o.profile || {};
        const eff = o.efficiency || {};
        const speed = num(t.speedKmh);
        const sleeping = Boolean(t.carLocked || t.huPowerOff);
        const stage = t.stage ? String(t.stage) : '';
        this._endedThisTick = false;

        if (sleeping) {
            if (this.current) {
                const endAt = this.current.lastMoveAt ? Math.min(now, this.current.lastMoveAt + 60000) : now;
                this._finish(endAt, 'sleep', false, now);
            }
            this._lastSampleT = 0;
            this._parkSince = 0;
            this._idleSince = 0;
        } else {
            const dt = this._lastSampleT > 0 ? (now - this._lastSampleT) / 1000 : 0;
            this._lastSampleT = now;
            const moving = speed !== null && speed > 2;
            if (moving) {
                this._parkSince = 0;
                this._idleSince = 0;
            } else if (speed !== null && speed < 1) {
                if (!this._parkSince) this._parkSince = now;
                if (!this._idleSince) this._idleSince = now;
            } else if (speed !== null && speed >= 1.2) {
                this._parkSince = 0;
                this._idleSince = 0;
            }
            if (!this.current) {
                if (moving) this._start(now);
            } else {
                this._accumulate(t, profile, eff, speed, dt, now);
                const c = this.current;
                if (c && stage === 'P' && speed !== null && speed < 1 && this._parkSince &&
                    now - this._parkSince >= 5000 && (c.distKm >= 0.05 || now - c.startedAt >= 20000)) {
                    this._finish(this._parkSince, 'parked', true, now);
                } else if (c && speed !== null && speed < 1 && this._idleSince &&
                    now - this._idleSince >= 600000 && c.distKm >= 0.05) {
                    this._finish(this._idleSince, 'idle', true, now);
                }
            }
        }
        return {
            active: Boolean(this.current),
            current: this.getCurrentTrip(),
            activeSummary: (this.summaryUntilMs > now && this.lastTrip) ? this.lastTrip : null,
            ended: this._endedThisTick,
        };
    }

    getCurrentTrip() {
        const c = this.current;
        if (!c) return null;
        const engineOnDist = c.fuelDistKm;
        return {
            startedAt: Math.round(c.startedAt),
            distKm: round(c.distKm, 3),
            durationSec: Math.max(0, Math.round(((c.lastT || c.startedAt) - c.startedAt) / 1000)),
            fuelL: round(c.fuelL, 3),
            fuelL100: (engineOnDist >= 0.05 && c.fuelL > 0.0005) ? round(c.fuelL / engineOnDist * 100, 2) : null,
            evKwh: round(c.evKwh, 3),
            evKmPerKwh: (c.evDistKm >= 0.05 && c.evKwh > 0.002) ? round(c.evDistKm / c.evKwh, 2) : null,
        };
    }

    getLastTrip() { return this.lastTrip; }

    /** Summary currently scheduled to be displayed (after a trip ended while parked). */
    getActiveSummary(now) {
        const n = num(now) !== null ? now : Date.now();
        return (this.summaryUntilMs > n && this.lastTrip) ? this.lastTrip : null;
    }
}

module.exports = {
    OVERSPEED_CFG, overspeedThresholds, evaluateOverspeed,
    TRAFFIC_CFG, evaluateTrafficLightAdvice, trafficAdviceLabel,
    DEST_CFG, evaluateDestEnergy,
    TripTracker,
};
