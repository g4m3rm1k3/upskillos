// Sprint 7: a new client, the whole method, written by hand: requirements, model, schema, data, report.
import { accepts, column, objectExists, rows, sameRows, table } from '../../guided/sqlChecks.js'

const PARENTS = `INSERT INTO patients (patient_id, full_name, email) VALUES (900, 'Probe Patient', 'probe@clinic.test');
INSERT INTO therapists (therapist_id, full_name, specialty) VALUES (900, 'Probe Therapist', 'Probe');
INSERT INTO treatments (treatment_id, name, standard_fee) VALUES (900, 'Probe Treatment', 10);
INSERT INTO appointments (appointment_id, patient_id, therapist_id, appt_date) VALUES (900, 900, 900, '2025-01-01');`

const BILLING = `SELECT a.appointment_id, p.full_name AS patient_name, t.full_name AS therapist_name, SUM(at.fee_charged) AS total_fee
FROM appointments a
JOIN patients p ON p.patient_id = a.patient_id
JOIN therapists t ON t.therapist_id = a.therapist_id
JOIN appointment_treatments at ON at.appointment_id = a.appointment_id
GROUP BY a.appointment_id, p.full_name, t.full_name;`

const nn = (db, t, c) => Boolean(column(db, t, c)?.notNull)
const fk = (db, t, c, to) => column(db, t, c)?.fk?.table?.toLowerCase() === to

export default {
  id: 'sprint-7',
  number: 7,
  company: 'PulseFit Physiotherapy',
  title: 'Your First Solo Job',
  subtitle: 'The whole method, written by hand',
  accent: '#059669',
  skills: ['requirements', 'keys', 'relationships', 'normalization', 'integrity', 'queries'],
  headline: 'A new client, from their notes to a working database',
  intro: 'Dr. Hannah Cho runs PulseFit Physiotherapy from a spreadsheet. No builder this time, and fewer hints: you write every table yourself. The checks still tell you exactly what’s missing.',
  seedSql: '',
  requirements: [
    { id: 'P1', text: 'Each patient has a full name and an email; no two patients share an email.' },
    { id: 'P2', text: 'Each therapist has a full name and a specialty.' },
    { id: 'P3', text: 'Each appointment has exactly one patient, one therapist and a date.' },
    { id: 'P4', text: 'An appointment can include several treatments; a treatment is given in many appointments.' },
    { id: 'P5', text: 'Each treatment has a unique name and a standard fee.' },
    { id: 'P6', text: 'Each treatment given in an appointment records the fee charged that day, which never changes afterwards.' },
    { id: 'P7', text: 'No fee is ever negative.' },
    { id: 'P8', text: 'A billing report gives each appointment’s total fee, with the patient’s and therapist’s names.' },
  ],
  stages: [
    {
      id: 'request', label: 'The notes', kind: 'message',
      from: 'Dr. Hannah Cho, clinic director',
      paragraphs: [
        'Everything is in this sheet. Each row is an appointment: which patient, which therapist, and the treatments they had.',
        'Our fees go up every January, but an appointment always keeps the fee from its day: that’s what the patient was quoted.',
        'Reminders go to the patient’s email, so two patients can never share one.',
        'At the end of each day I need to see what every appointment came to.',
        'Could reminders go out by text message too? And yes, parking is free.',
      ],
      spreadsheet: {
        title: 'pulsefit_appointments.xlsx',
        headers: ['ApptDate', 'Patient', 'PatientEmail', 'Therapist', 'Specialty', 'Treatments'],
        rows: [
          ['2025-04-02', 'Jordan Lee', 'jordan@mail.com', 'Dr. Ortiz', 'Knee Rehab', 'Ultrasound ($60), Mobility ($90)'],
          ['2025-04-03', 'Jordan Lee', 'jordan@mail.com', 'Dr. Kim', 'Spine', 'Decompression ($110)'],
          ['2025-04-04', 'Mina Sato', 'mina@web.co', 'Dr. Ortiz', 'Knee Rehab', 'Mobility ($90)'],
        ],
      },
    },
    {
      id: 'sort', label: 'Sort it', kind: 'classify', quoted: true,
      prompt: 'Sort Dr. Cho’s notes.',
      categories: [
        { id: 'data', label: 'Data to store, or a rule about it' },
        { id: 'app', label: 'About the app, or not data' },
      ],
      wrongHint: 'Not quite: does it decide what is stored and what the database must allow?',
      items: [
        { id: 'c1', text: 'Each row is an appointment: which patient, which therapist, and the treatments they had.', correct: 'data', why: 'The core facts, and how they relate.' },
        { id: 'c2', text: 'An appointment always keeps the fee from its day.', correct: 'data', why: 'Harborline’s price problem again: the fee charged must be stored per appointment.' },
        { id: 'c3', text: 'Two patients can never share an email.', correct: 'data', why: 'A uniqueness rule.' },
        { id: 'c4', text: 'At the end of each day I need to see what every appointment came to.', correct: 'data', why: 'A report: no new table, but the data must be able to answer it.' },
        { id: 'c5', text: 'Could reminders go out by text message too?', correct: 'app', why: 'How the app sends reminders. (If she wants phone numbers stored for it, that’s a question to ask her.)' },
        { id: 'c6', text: 'Parking is free.', correct: 'app', why: 'True, and nothing to do with the database.' },
      ],
    },
    {
      id: 'translate', label: 'Requirements', kind: 'choose',
      showRequirements: 'PulseFit requirements, version 1',
      items: [
        {
          id: 'p3', req: 'P3', quote: 'Each row is an appointment: which patient, which therapist…',
          options: [
            { text: 'Each appointment has exactly one patient, one therapist and a date.', correct: true, why: 'Right: two one-to-many relationships.' },
            { text: 'An appointment can have several therapists.', correct: false, why: 'Every row has one. If that changes, ask, then add a table.' },
          ],
        },
        {
          id: 'p4', req: 'P4', quote: '…and the treatments they had.',
          options: [
            { text: 'An appointment can include several treatments; a treatment is given in many appointments.', correct: true, why: 'Right: many-to-many, so a junction table.' },
            { text: 'Each appointment has one treatment.', correct: false, why: 'Jordan’s first appointment had two.' },
          ],
        },
        {
          id: 'p6', req: 'P6', quote: 'Our fees go up every January, but an appointment always keeps the fee from its day.',
          options: [
            { text: 'Each treatment given in an appointment records the fee charged that day, which never changes afterwards.', correct: true, why: 'Right: the clinic’s version of unit_price.' },
            { text: 'Each treatment has one fee, which is used for every appointment.', correct: false, why: 'Then January would rewrite every past bill.' },
          ],
        },
        {
          id: 'p1', req: 'P1', quote: 'Reminders go to the patient’s email, so two patients can never share one.',
          options: [
            { text: 'Each patient has a full name and an email; no two patients share an email.', correct: true, why: 'Right: NOT NULL and UNIQUE.' },
            { text: 'The email is the patient’s key.', correct: false, why: 'Emails change. Give patients a patient_id; keep email UNIQUE.' },
          ],
        },
      ],
    },
    {
      id: 'model', label: 'Model', kind: 'classify', compact: true,
      prompt: 'Where does each thing go?',
      categories: [
        { id: 'entity', label: 'Entity (a table)' },
        { id: 'attr', label: 'Attribute of one entity' },
        { id: 'link', label: 'Attribute of the appointment–treatment link' },
        { id: 'none', label: 'Not data' },
      ],
      wrongHint: 'Not quite: is it a thing the clinic keeps many of, a fact about one of them, a fact about one treatment in one appointment, or not data?',
      items: [
        { id: 'patient', text: 'patient', correct: 'entity', why: 'Many patients, told apart.' },
        { id: 'therapist', text: 'therapist', correct: 'entity', why: 'Many therapists, told apart.' },
        { id: 'appointment', text: 'appointment', correct: 'entity', why: 'The event that ties a patient and a therapist to a date.' },
        { id: 'treatment', text: 'treatment', correct: 'entity', why: 'A catalogue of treatments, each with a standard fee.' },
        { id: 'specialty', text: 'specialty', correct: 'attr', why: 'A fact about a therapist. In the sheet it repeats on every appointment: a 3NF problem the design fixes.' },
        { id: 'date', text: 'appointment date', correct: 'attr', why: 'A fact about the appointment.' },
        { id: 'standard', text: 'standard fee', correct: 'attr', why: 'A fact about the treatment, today.' },
        { id: 'charged', text: 'fee charged', correct: 'link', why: 'A fact about this treatment in this appointment (P6): it lives in the junction table.' },
        { id: 'parking', text: 'parking', correct: 'none', why: 'Free, and not data.' },
      ],
    },
    {
      id: 'schema', label: 'Write the schema', kind: 'sql', diagram: true,
      teach: ['Use Harborline’s conventions: keys named <table>_id, foreign keys with the same name as the key they point at, and every rule in P1 to P7 enforced by the database itself.'],
      prompt: 'Write the five CREATE TABLE statements.',
      starter: `-- Tables and their columns:
--   patients(patient_id, full_name, email)
--   therapists(therapist_id, full_name, specialty)
--   appointments(appointment_id, patient_id, therapist_id, appt_date)
--   treatments(treatment_id, name, standard_fee)
--   appointment_treatments(appointment_treatment_id, appointment_id, treatment_id, fee_charged)
-- Create a table before any table that points at it.

CREATE TABLE patients (
  patient_id INTEGER PRIMARY KEY
  -- TODO
);
`,
      hints: [
        'Fees are REAL, with CHECK (fee >= 0) on both standard_fee and fee_charged (P7).',
        'appointment_treatments has two foreign keys: appointment_id REFERENCES appointments(appointment_id), treatment_id REFERENCES treatments(treatment_id).',
      ],
      solution: `CREATE TABLE patients (
  patient_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE therapists (
  therapist_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  specialty TEXT NOT NULL
);

CREATE TABLE appointments (
  appointment_id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id),
  therapist_id INTEGER NOT NULL REFERENCES therapists(therapist_id),
  appt_date TEXT NOT NULL
);

CREATE TABLE treatments (
  treatment_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  standard_fee REAL NOT NULL CHECK (standard_fee >= 0)
);

CREATE TABLE appointment_treatments (
  appointment_treatment_id INTEGER PRIMARY KEY,
  appointment_id INTEGER NOT NULL REFERENCES appointments(appointment_id),
  treatment_id INTEGER NOT NULL REFERENCES treatments(treatment_id),
  fee_charged REAL NOT NULL CHECK (fee_charged >= 0)
);
`,
      checks: async ({ db }) => {
        const names = ['patients', 'therapists', 'appointments', 'treatments', 'appointment_treatments']
        const missing = names.filter(n => !table(db, n))
        if (missing.length) return [{ label: 'All five tables exist.', pass: false, why: `Still missing: ${missing.join(', ')}.` }]
        const parents = await accepts(db, PARENTS)
        const negStd = !(await accepts(db, "INSERT INTO treatments (name, standard_fee) VALUES ('Bad', -1);"))
        const negFee = !(await accepts(db, `${PARENTS}\nINSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES (900, 900, -50);`))
        const ghost = !(await accepts(db, "INSERT INTO appointments (patient_id, therapist_id, appt_date) VALUES (99, 99, '2025-04-05');"))
        const dupEmail = !(await accepts(db, `${PARENTS}\nINSERT INTO patients (full_name, email) VALUES ('Copy', 'probe@clinic.test');`))
        return [
          { label: 'All five tables exist.', pass: true },
          { label: 'P1: patients need a name and an email, and emails are unique.', pass: nn(db, 'patients', 'full_name') && nn(db, 'patients', 'email') && dupEmail },
          { label: 'P2: therapists need a name and a specialty.', pass: nn(db, 'therapists', 'full_name') && nn(db, 'therapists', 'specialty') },
          { label: 'P3: an appointment needs a real patient, a real therapist and a date.', pass: fk(db, 'appointments', 'patient_id', 'patients') && fk(db, 'appointments', 'therapist_id', 'therapists') && nn(db, 'appointments', 'patient_id') && nn(db, 'appointments', 'therapist_id') && nn(db, 'appointments', 'appt_date') && ghost },
          { label: 'P4: the junction table links real appointments to real treatments.', pass: fk(db, 'appointment_treatments', 'appointment_id', 'appointments') && fk(db, 'appointment_treatments', 'treatment_id', 'treatments') && nn(db, 'appointment_treatments', 'appointment_id') && nn(db, 'appointment_treatments', 'treatment_id') },
          { label: 'P5: treatment names are required and unique, and have a standard fee.', pass: nn(db, 'treatments', 'name') && Boolean(column(db, 'treatments', 'name')?.unique) && nn(db, 'treatments', 'standard_fee') },
          { label: 'P6: each treatment given records its fee.', pass: nn(db, 'appointment_treatments', 'fee_charged') },
          { label: 'P7: no fee can be negative.', pass: negStd && negFee },
          { label: 'A complete, valid set of rows is accepted.', pass: parents, why: parents ? '' : 'A valid patient, therapist, treatment and appointment were refused: check the column names against the list.' },
        ]
      },
    },
    {
      id: 'load', label: 'Load the sheet', kind: 'sql',
      teach: ['The sheet’s rows become rows in five tables. The first four are written for you; the Treatments column, the 1NF problem, is yours.'],
      prompt: 'Add the appointment_treatments rows from the Treatments column, with the fee charged on the day.',
      starter: `INSERT INTO patients (patient_id, full_name, email) VALUES
  (1, 'Jordan Lee', 'jordan@mail.com'),
  (2, 'Mina Sato', 'mina@web.co');
INSERT INTO therapists (therapist_id, full_name, specialty) VALUES
  (1, 'Dr. Ortiz', 'Knee Rehab'),
  (2, 'Dr. Kim', 'Spine');
INSERT INTO treatments (treatment_id, name, standard_fee) VALUES
  (1, 'Ultrasound', 60.00),
  (2, 'Mobility', 90.00),
  (3, 'Decompression', 110.00);
INSERT INTO appointments (appointment_id, patient_id, therapist_id, appt_date) VALUES
  (1, 1, 1, '2025-04-02'),
  (2, 1, 2, '2025-04-03'),
  (3, 2, 1, '2025-04-04');

-- TODO: INSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES ...
`,
      hints: ['Appointment 1 had two treatments, so it gets two rows: (1, 1, 60.00) and (1, 2, 90.00).'],
      solution: `INSERT INTO patients (patient_id, full_name, email) VALUES
  (1, 'Jordan Lee', 'jordan@mail.com'),
  (2, 'Mina Sato', 'mina@web.co');
INSERT INTO therapists (therapist_id, full_name, specialty) VALUES
  (1, 'Dr. Ortiz', 'Knee Rehab'),
  (2, 'Dr. Kim', 'Spine');
INSERT INTO treatments (treatment_id, name, standard_fee) VALUES
  (1, 'Ultrasound', 60.00),
  (2, 'Mobility', 90.00),
  (3, 'Decompression', 110.00);
INSERT INTO appointments (appointment_id, patient_id, therapist_id, appt_date) VALUES
  (1, 1, 1, '2025-04-02'),
  (2, 1, 2, '2025-04-03'),
  (3, 2, 1, '2025-04-04');
INSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES
  (1, 1, 60.00),
  (1, 2, 90.00),
  (2, 3, 110.00),
  (3, 2, 90.00);
`,
      checks: async ({ db }) => {
        const got = rows(db, 'SELECT a.appointment_id, t.name, x.fee_charged FROM appointment_treatments x JOIN appointments a ON a.appointment_id = x.appointment_id JOIN treatments t ON t.treatment_id = x.treatment_id;')
        const pass = sameRows(got, [[1, 'Ultrasound', 60], [1, 'Mobility', 90], [2, 'Decompression', 110], [3, 'Mobility', 90]])
        return [{ label: 'Every treatment in the sheet is a row, with its fee.', pass, why: pass ? 'Four facts that were in three cells are four rows.' : `There are ${got?.length ?? 0} treatment rows; the sheet has 4.` }]
      },
    },
    {
      id: 'billing', label: 'The report', kind: 'sql',
      prompt: 'Create a view called clinic_billing (P8): appointment_id, patient_name, therapist_name, total_fee.',
      starter: 'CREATE VIEW clinic_billing AS\nSELECT a.appointment_id\nFROM appointments a;\n',
      hints: ['Join appointments to patients, therapists and appointment_treatments; SUM the fee_charged; GROUP BY the appointment and the two names.'],
      solution: `CREATE VIEW clinic_billing AS\n${BILLING}\n`,
      checks: async ({ db }) => {
        const exists = objectExists(db, 'view', 'clinic_billing')
        const pass = exists && sameRows(rows(db, 'SELECT * FROM clinic_billing;'), [[1, 'Jordan Lee', 'Dr. Ortiz', 150], [2, 'Jordan Lee', 'Dr. Kim', 110], [3, 'Mina Sato', 'Dr. Ortiz', 90]])
        return [{ label: 'clinic_billing gives each appointment’s total, with both names.', pass, why: exists ? (pass ? '' : 'The view exists, but its rows aren’t right yet: there should be three, totalling 150, 110 and 90.') : 'There’s no view called clinic_billing yet.' }]
      },
    },
    {
      id: 'prove', label: 'Hand it over', kind: 'prove',
      prompt: 'Before handing it over, try to break it. Predict, then run.',
      attempts: [
        { label: 'A treatment charged at −50', sql: 'INSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES (3, 1, -50);', expect: 'refused', why: 'P7.' },
        { label: 'A new patient with Jordan’s email', sql: "INSERT INTO patients (full_name, email) VALUES ('Jordan Leigh', 'jordan@mail.com');", expect: 'refused', why: 'P1: the reminder could go to the wrong person.' },
        { label: 'An appointment for patient 99', sql: "INSERT INTO appointments (patient_id, therapist_id, appt_date) VALUES (99, 1, '2025-04-05');", expect: 'refused', why: 'P3: no patient 99.' },
        { label: 'Ultrasound added to Mina’s appointment', sql: 'INSERT INTO appointment_treatments (appointment_id, treatment_id, fee_charged) VALUES (3, 1, 60.00);', expect: 'accepted', why: 'P4: another treatment, another row.' },
        {
          label: 'January: Mobility goes up to $95', sql: "UPDATE treatments SET standard_fee = 95.00 WHERE name = 'Mobility';",
          question: 'Does Jordan’s first appointment (Ultrasound $60 + Mobility $90) change from $150?',
          options: [{ id: 'no', label: 'No, still $150' }, { id: 'yes', label: 'Yes, now $155' }],
          answer: 'no', show: 'SELECT * FROM clinic_billing ORDER BY appointment_id;',
          verify: r => r.find(x => x[0] === 1)?.[3] === 150 && r.find(x => x[0] === 3)?.[3] === 150,
          why: 'Bills use fee_charged (P6), so January changes only future appointments. (Mina’s is $150 now: the ultrasound you just added.)',
        },
      ],
    },
    {
      id: 'done', label: 'The method', kind: 'message',
      from: 'Looking back',
      paragraphs: [
        'You started from someone’s words and ended with a database that refuses bad data. Every step was the same few moves: sort what was said, write precise requirements, find the entities and where each fact belongs, build the tables, try to break them, and change the design when the requirements change.',
        'What came next for Harborline would come next anywhere: indexes and query plans when the data grows (physical design), backups, and migrations kept as files in version control.',
      ],
      closing: 'The requirements were never final, and neither was the design. That’s not a failure of planning: it’s how databases are built.',
    },
  ],
}
