def rate:
    type == "number" and . > 0 and . <= 9007199254740991 and floor == .;

def clock_time:
    type == "string" and test("\\A([01][0-9]|2[0-3]):[0-5][0-9]\\z");

def price:
    [floor | tostring | explode | reverse | implode | scan(".{1,3}")]
    | join("\u00a0") | explode | reverse | implode
    | . + "\u00a0₽";

def set_value($name; $value):
    "<!--# set var=\"rent_tariff_\($name)\" value=\"\($value)\" -->";

def period:
    type == "object" and (.days == "Будни" or .days == "Выходные" or .days == "Ежедневно")
    and (.from | clock_time) and (.to | clock_time) and .from < .to
    and (.largeHall | rate) and (.smallHall | rate);

def period_values($key):
    set_value($key + "_days"; .days),
    set_value($key + "_from"; .from),
    set_value($key + "_to"; .to),
    set_value($key + "_large"; (.largeHall | price)),
    set_value($key + "_small"; (.smallHall | price));

["morning", "daytime", "evening", "weekend"] as $periods
| if length == 1 then .[0] else error("Expected one JSON object") end
| . as $tariffs
| if all($periods[]; . as $key | $tariffs[$key] | period)
  then
    ($periods[] as $key | .[$key] | period_values($key)),
    (.morning | set_value("morning_rate";
        (if .largeHall == .smallHall then "" else "от " end)
        + ([.largeHall, .smallHall] | min | price)))
  else error("Invalid rental tariffs")
  end
