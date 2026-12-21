// The lab's own data: a made-up fleet of 32 electric bikes (generated once, then fixed).
// It is not real product data, and not any course's assignment data: it has the same shape of
// problem as classic car data (motor power against range), so the skills transfer.
// Columns: model, type (city, folding, mountain, cargo), motor_w (motor power, watts), battery_wh
// (battery size, watt-hours), range_km (distance on one charge), weight_kg, gears, price_usd.
export const EBIKES_CSV = `model,type,motor_w,battery_wh,range_km,weight_kg,gears,price_usd
Metro,city,350,625,57.9,23.5,3,1550
Commuter,city,350,500,46.4,24.4,3,1710
Avenue,city,350,400,33.5,24.4,3,1690
Canal,city,250,500,56.0,21.5,8,1590
Tram,city,250,500,53.8,21.9,8,1130
Plaza,city,350,500,39.8,22.0,7,1620
Harbor,city,250,400,40.0,25.8,7,1580
Market,city,350,500,45.9,23.2,8,1500
Station,city,350,500,48.7,25.3,3,1600
Bridge,city,250,500,48.9,25.3,3,1150
Pocket,folding,250,418,51.4,17.2,3,1420
Fold,folding,250,500,50.0,20.8,3,1450
Compact,folding,350,418,38.2,19.3,7,1580
Hinge,folding,350,360,36.1,18.1,7,1690
Satchel,folding,250,360,38.1,19.2,7,1560
Locker,folding,250,300,30.3,21.0,3,1310
Ridge,mountain,1000,500,28.0,27.6,11,2780
Summit,mountain,500,900,65.3,27.5,11,2300
Gravel,mountain,500,900,70.5,23.9,9,2570
Switchback,mountain,750,625,38.5,26.5,11,2090
Boulder,mountain,750,900,54.2,27.6,9,2440
Canyon,mountain,1000,625,34.9,24.8,11,2650
Talus,mountain,500,750,57.1,25.2,12,2590
Scree,mountain,500,750,57.1,28.6,11,1860
Crag,mountain,750,750,49.7,27.1,9,2780
Hauler,cargo,500,1000,73.7,37.5,7,2950
Porter,cargo,500,625,40.1,44.4,9,2780
Longtail,cargo,500,750,56.6,32.2,8,2640
Box,cargo,750,625,36.8,39.2,7,2660
Mule,cargo,500,625,42.3,37.2,8,2880
Freight,cargo,1000,750,36.4,36.9,8,3240
Wagon,cargo,1000,625,31.6,37.1,7,2770`

export const EBIKES_FILE = 'ebikes.csv'

/** The CSV as rows of objects, numbers parsed: what pandas.read_csv gives. */
export function parseCsv(text) {
  const [head, ...lines] = text.trim().split('\n')
  const cols = head.split(',')
  return lines.map(line => Object.fromEntries(line.split(',').map((cell, i) => [cols[i], cell !== '' && !Number.isNaN(Number(cell)) ? Number(cell) : cell])))
}

export const EBIKES = parseCsv(EBIKES_CSV)
export const COLUMNS = Object.keys(EBIKES[0])
export const column = name => EBIKES.map(row => row[name])

/** Python that puts the data set into the file the learner's code reads. Runs before every example and challenge. */
export const SETUP = `with open('${EBIKES_FILE}', 'w') as f:\n    f.write("""${EBIKES_CSV}\n""")`
