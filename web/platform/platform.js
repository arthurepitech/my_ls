// The clock and time zone of the WebAssembly build. Emscripten reads both from the
// browser; the demo needs them fixed: the samples are dated against a frozen clock and
// shown in the zone of their reference outputs (TZ, UTC by default).
addToLibrary({
  // The clock of clock_gettime(CLOCK_REALTIME): Module.frozenNow (ms) when set.
  emscripten_date_now: () => Module["frozenNow"] ?? Date.now(),

  // localtime_r in the zone named by the TZ variable, through Intl.
  _localtime_js__i53abi: true,
  _localtime_js__deps: ["$ENV"],
  _localtime_js: (time, tmPtr) => {
    const date = new Date(time * 1000);
    if (isNaN(date.getTime())) return 1;
    const zone = ENV["TZ"] || "UTC";
    const offsetAt = (when) => {
      const parts = {};
      const format = new Intl.DateTimeFormat("en-US", {
        timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "numeric", second: "numeric",
      });
      for (const part of format.formatToParts(when)) parts[part.type] = Number(part.value);
      const local = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
      return { parts, offset: (local - Math.floor(when.getTime() / 1000) * 1000) / 1000 };
    };
    const { parts, offset } = offsetAt(date);
    const year = parts.year;
    const january = offsetAt(new Date(Date.UTC(year, 0, 1))).offset;
    const july = offsetAt(new Date(Date.UTC(year, 6, 1))).offset;
    const local = new Date(Date.UTC(year, parts.month - 1, parts.day));
    const yday = Math.round((local.getTime() - Date.UTC(year, 0, 1)) / 86400000);
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_sec, 'parts.second', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_min, 'parts.minute', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_hour, 'parts.hour', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_mday, 'parts.day', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_mon, 'parts.month - 1', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_year, 'year - 1900', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_wday, 'local.getUTCDay()', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_yday, 'yday', 'i32') }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_gmtoff, 'offset', LONG_TYPE) }}};
    {{{ makeSetValue('tmPtr', C_STRUCTS.tm.tm_isdst, 'Number(january !== july && offset === Math.max(january, july))', 'i32') }}};
    return 0;
  },
});
