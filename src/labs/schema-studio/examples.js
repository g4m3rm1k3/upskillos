// The built-in example: a small vet clinic. One wide sheet, as the clinic keeps it, still
// to be normalized (composite key, partial and transitive dependencies, a chain three deep),
// beside a stock system that is already designed (relationships, an optional FK, CHECKs,
// defaults). Loading it and pressing "Apply the split" on the sheet walks the whole method.
import { newColumn, newTable } from './model.js'

const c = (name, extra) => newColumn(name, extra)
// A process step: its words, a note, its attributes, and the things it touches with C R U D.
const step = (text, data, attrs, ...touches) => ({ text, data, attrs, touches: touches.map(([thing, crud]) => ({ thing, crud: crud.split('') })) })

function visitSheet() {
  const t = newTable('visit_sheet', 40, 40)
  t.columns = [
    c('visit_id', { type: 'INTEGER', pk: true, notNull: true, note: 'Number the clinic gives each visit' }),
    c('treatment_code', { type: 'VARCHAR(10)', pk: true, notNull: true, note: 'The clinic’s code for a treatment, as printed on invoices' }),
    c('visit_date', { type: 'DATE', notNull: true, dependsOn: ['visit_id'], note: 'Day the pet was seen' }),
    c('pet_id', { type: 'INTEGER', notNull: true, dependsOn: ['visit_id'], note: 'Number the clinic gives each pet' }),
    c('pet_name', { type: 'VARCHAR(40)', dependsOn: ['pet_id'], note: 'The pet’s name (not unique)' }),
    c('species', { type: 'VARCHAR(20)', dependsOn: ['pet_id'], note: 'Kind of animal' }),
    c('owner_id', { type: 'INTEGER', dependsOn: ['pet_id'], note: 'Number the clinic gives each owner' }),
    c('owner_name', { type: 'VARCHAR(60)', dependsOn: ['owner_id'], note: 'Owner’s name as on the invoice' }),
    c('owner_phone', { type: 'VARCHAR(20)', dependsOn: ['owner_id'], note: 'Owner’s contact number' }),
    c('vet_id', { type: 'INTEGER', dependsOn: ['visit_id'], note: 'Number of the vet who saw the pet' }),
    c('vet_name', { type: 'VARCHAR(60)', dependsOn: ['vet_id'], note: 'Vet’s name' }),
    c('treatment_name', { type: 'VARCHAR(60)', dependsOn: ['treatment_code'], note: 'Treatment as named on the price list' }),
    c('unit_price', { type: 'DECIMAL(8,2)', check: 'unit_price >= 0', dependsOn: ['treatment_code'], note: 'Price of one unit of the treatment (assumption A-2)' }),
    c('quantity', { type: 'INTEGER', notNull: true, default: '1', check: 'quantity > 0', note: 'How many units were given at this visit' }),
  ]
  t.rows = [
    ['101', 'VAC', '2025-03-02', '7', 'Biscuit', 'Dog', '3', 'R. Osei', '555-0142', '2', 'Dr Varga', 'Vaccination', '45.00', '1'],
    ['101', 'NAIL', '2025-03-02', '7', 'Biscuit', 'Dog', '3', 'R. Osei', '555-0142', '2', 'Dr Varga', 'Nail trim', '12.00', '1'],
    ['102', 'VAC', '2025-03-02', '9', 'Mochi', 'Cat', '4', 'L. Haddad', '555-0188', '1', 'Dr Ahn', 'Vaccination', '45.00', '1'],
    ['103', 'XRAY', '2025-03-05', '8', 'Pepper', 'Dog', '3', 'R. Osei', '555-0142', '1', 'Dr Ahn', 'X-ray', '120.00', '2'],
    ['103', 'VAC', '2025-03-05', '8', 'Pepper', 'Dog', '3', 'R. Osei', '555-0142', '1', 'Dr Ahn', 'Vaccination', '45.00', '1'],
  ]
  return t
}

function stock() {
  const supplier = newTable('supplier', 40, 520)
  supplier.columns = [
    c('supplier_id', { type: 'INTEGER', pk: true, notNull: true, note: 'Number the clinic gives each supplier' }),
    c('name', { type: 'VARCHAR(60)', notNull: true, note: 'Supplier’s trading name' }),
    c('email', { type: 'VARCHAR(120)', notNull: true, unique: true, note: 'Where orders are sent' }),
  ]
  supplier.rows = [['1', 'PetMed Wholesale', 'orders@petmed.example'], ['2', 'Farm & Field', 'sales@farmfield.example']]

  const item = newTable('stock_item', 400, 520)
  item.columns = [
    c('item_id', { type: 'INTEGER', pk: true, notNull: true, note: 'Number the clinic gives each stock item' }),
    c('name', { type: 'VARCHAR(60)', notNull: true, note: 'Item as named on the shelf label' }),
    c('supplier_id', { type: 'INTEGER', notNull: true, fk: { table: 'supplier', column: 'supplier_id' }, note: 'The supplier this item is bought from' }),
    c('on_hand', { type: 'INTEGER', notNull: true, default: '0', check: 'on_hand >= 0', note: 'Units in the store room now' }),
    c('reorder_at', { type: 'INTEGER', notNull: true, default: '5', check: 'reorder_at >= 0', note: 'Reorder when on_hand falls to this' }),
  ]
  item.rows = [['1', 'Rabies vaccine', '1', '24', '10'], ['2', 'Bandage roll', '2', '60', '20']]

  const order = newTable('stock_order', 760, 520)
  order.columns = [
    c('order_id', { type: 'INTEGER', pk: true, notNull: true, note: 'Number of the order' }),
    c('item_id', { type: 'INTEGER', notNull: true, fk: { table: 'stock_item', column: 'item_id' }, note: 'The item ordered' }),
    c('quantity', { type: 'INTEGER', notNull: true, check: 'quantity > 0', note: 'Units ordered' }),
    c('ordered_on', { type: 'DATE', notNull: true, default: 'CURRENT_DATE', note: 'Day the order was placed' }),
    c('received_on', { type: 'DATE', check: 'received_on IS NULL OR received_on >= ordered_on', note: 'Day it arrived; NULL means not yet' }),
    c('replaces_order_id', { type: 'INTEGER', fk: { table: 'stock_order', column: 'order_id' }, note: 'The earlier order this one corrects, if any' }),
  ]
  order.rows = [['1', '1', '20', '2025-02-20', '2025-02-24', ''], ['2', '2', '40', '2025-03-01', '', '']]
  // Designed tables: their FDs were thought through (the key decides every column).
  return [supplier, item, order].map(t => ({ ...t, fdReviewed: true }))
}

// The design document for the example, filled in completely: the worked answer the Docs tab's
// help (docGuide.md) quotes from. Riverbend Vet Clinic is invented.
export function exampleDocData() {
  const stake = (name, type, goal, data, power, interest, contact) => ({ name, type, goal, data, power, interest, contact })
  const req = (type, text, stakeholder, priority, check) => ({ type, text, stakeholder, priority, check })
  const rule = (text, type, where) => ({ text, type, where })
  const areas = ['Owners and pets', 'Visits and treatments given', 'Treatment price list', 'Stock, suppliers, orders', 'Reports']
  const role = (name, forWho, ...perms) => ({ role: name, for: forWho, perms: Object.fromEntries(areas.map((a, i) => [a, perms[i].split('')])) })
  return {
    header: {
      name: 'Riverbend Vet Clinic Records', version: '1.0', author: 'Your name',
      readers: 'The clinic owner and practice manager, to confirm it; the developer who builds the clinic app',
      inScope: 'Owners, pets, visits, treatments given, vets, medical stock, suppliers, stock orders',
      outScope: 'Appointment booking, staff payroll, card payments, the clinic website',
      assumptions: 'A-1: One clinic, one shared database.\nA-2: A treatment’s price is fixed until the clinic changes its price list.\nA-3: A pet has exactly one owner on record.',
      dbms: 'SQLite for the prototype; PostgreSQL in production',
      scenario: 'A small vet clinic with three vets keeps every visit on one wide spreadsheet: a row per treatment given, repeating the pet’s and owner’s details each time. Receptionists book visits and take payment, vets record the treatments, and the practice manager keeps the medical stock and orders it from two suppliers. The owner wants correct invoices and no more running out of vaccines.',
    },
    stakeholders: [
      stake('Clinic owner', 'Owner, sponsor', 'Correct invoices; no stock-outs', 'Reads reports', 'H', 'H', 'Weekly meeting'),
      stake('Receptionists', 'Primary user, data entry', 'Fast check-in and billing', 'Create owners, pets and visits', 'M', 'H', 'Watch a morning at the desk'),
      stake('Vets', 'Primary user', 'See a pet’s history; record treatments', 'Read history, add treatments', 'M', 'H', 'Interview each vet'),
      stake('Practice manager', 'Owner of stock', 'Reorder before items run out', 'Reads stock, creates orders', 'M', 'H', 'Interview; read the paper stock book'),
      stake('Pet owners', 'Affected, reader', 'A correct bill', 'Read their invoice', 'L', 'H', 'Short survey at the desk'),
      stake('Suppliers', 'External', 'Clear orders', 'Receive orders', 'L', 'L', 'Their order forms'),
      stake('IT contractor', 'Maintainer', 'Backups and accounts', 'Administers the database', 'M', 'M', 'Email'),
    ],
    purpose: 'The database exists to record every pet’s visits and treatments and the clinic’s medical stock, for the clinic’s staff, so that the clinic bills correctly and never runs out of supplies.',
    goals: [
      { text: 'Replace the visit spreadsheet with one record per owner, pet and visit', objectives: ['An owner’s phone number is stored once, however many visits their pets have.'] },
      { text: 'Bill every visit correctly', objectives: ['A visit’s total is the sum of each treatment’s price times its quantity, from one query.'] },
      { text: 'Never run out of medical stock', objectives: ['The practice manager can list every item at or below its reorder level in one query, every morning.'] },
    ],
    requirements: [
      req('F', 'Receptionists register an owner and their pets once, and reuse them at every visit', 'Receptionists', 'Must', 'A second visit needs no owner details retyped'),
      req('F', 'Vets record each treatment given at a visit, with a quantity', 'Vets', 'Must', 'A visit lists its treatments and quantities'),
      req('F', 'Receptionists produce a visit’s invoice total', 'Receptionists', 'Must', 'Query returns price × quantity summed per visit'),
      req('F', 'Vets see a pet’s full visit history', 'Vets', 'Should', 'Query lists every visit of one pet, newest first'),
      req('F', 'The practice manager sees which stock items need reordering', 'Practice manager', 'Must', 'Query lists items where on_hand ≤ reorder_at'),
      req('F', 'The practice manager records an order and the day it arrives', 'Practice manager', 'Must', 'An order row has ordered_on and, later, received_on'),
      req('NF', 'Only staff accounts can read owners’ phone numbers (security)', 'Clinic owner', 'Must', 'A non-staff account is refused'),
      req('NF', 'The database is backed up nightly and a restore has been tested (availability)', 'IT contractor', 'Should', 'Restore succeeds on a test machine'),
      req('F', 'Receptionists book appointments ahead of time', 'Receptionists', 'Won’t', 'Not in this version (out of scope, 0.1); kept so a later version can pick it up'),
    ],
    roleAreas: areas,
    roles: [
      role('Receptionist', ['Receptionists'], 'CRU', 'CRU', 'R', 'R', 'R'),
      role('Vet', ['Vets'], 'R', 'CRU', 'R', 'R', 'R'),
      role('Practice manager', ['Practice manager'], 'R', 'R', 'CRU', 'CRUD', 'R'),
      role('Clinic owner', ['Clinic owner'], 'R', 'R', 'CRUD', 'R', 'R'),
      role('IT contractor', ['IT contractor'], 'CRUD', 'CRUD', 'CRUD', 'CRUD', 'CRUD'),
    ],
    processes: [
      { name: 'Record a visit', steps: [
        step('The receptionist finds the owner, or registers them', 'Search by phone number first', 'owner name, phone', ['Owner', 'CR']),
        step('The receptionist picks the pet, or registers it', 'An owner can have several pets', 'pet name, species, birth date', ['Pet', 'CR'], ['Owner', 'R']),
        step('The receptionist opens a visit for that pet, with today’s date and the vet', 'One visit per pet per appointment', 'visit date', ['Visit', 'C'], ['Pet', 'R'], ['Vet', 'R']),
        step('The vet adds each treatment given, with a quantity', 'Each treatment once per visit (BR-03)', 'quantity', ['Visit line', 'C'], ['Treatment', 'R'], ['Visit', 'R']),
        step('The receptionist prints the total', 'The total is worked out, not stored', 'total', ['Visit', 'R'], ['Visit line', 'R'], ['Treatment', 'R']),
      ] },
      { name: 'Reorder stock', steps: [
        step('The practice manager lists items at or below their reorder level', 'A daily report (BR-08)', 'on hand, reorder level', ['Stock item', 'R']),
        step('They place an order with the item’s supplier', 'One item per order', 'ordered on, quantity', ['Stock order', 'C'], ['Supplier', 'R'], ['Stock item', 'R']),
        step('When it arrives they mark it received and add the quantity to the stock', 'Received on is never before ordered on (BR-07)', 'received on', ['Stock order', 'U'], ['Stock item', 'U']),
      ] },
      { name: 'Keep the price list and the vet list', steps: [
        step('The clinic owner adds a treatment or changes its price', 'A price is never negative (BR-04)', 'treatment code, description, price', ['Treatment', 'CU']),
        step('The clinic owner adds a vet when one joins the clinic', 'Vets are kept when they leave, for old visits', 'vet name', ['Vet', 'C']),
      ] },
      { name: 'Add a supplier and its stock items', steps: [
        step('The practice manager records a new supplier and their email', 'Each supplier email is unique (BR-09)', 'supplier name, email', ['Supplier', 'C']),
        step('They add each stock item the supplier provides, with its reorder level', 'Each item comes from one supplier (BR-05)', 'item name, reorder level', ['Stock item', 'C'], ['Supplier', 'R']),
      ] },
    ],
    rules: [
      rule('Every pet has exactly one owner on record', 'Mandatory one-to-many', 'NOT NULL foreign key pet.owner_id'),
      rule('A visit is for one pet and is seen by one vet', 'Mandatory one-to-many', 'NOT NULL foreign keys on visit'),
      rule('A treatment appears at most once per visit; a quantity says how many', 'Uniqueness', 'Primary key (visit_id, treatment_code)'),
      rule('A quantity is at least 1, and a price is never negative', 'Validation', 'CHECK constraints'),
      rule('Each stock item comes from exactly one supplier', 'Mandatory one-to-many', 'NOT NULL foreign key stock_item.supplier_id'),
      rule('Stock on hand is never negative', 'Validation', 'CHECK on_hand >= 0'),
      rule('An order cannot arrive before it was placed', 'Validation', 'CHECK received_on >= ordered_on'),
      rule('Stock is reordered when it falls to its reorder level', 'Business process', 'Application (a daily report), not a constraint'),
      rule('Each supplier email is unique', 'Uniqueness', 'UNIQUE constraint'),
    ],
    endResult: {
      description: 'The finished database holds the clinic’s owners, pets, vets, visits and the treatments given at each, plus the medical stock, its suppliers and every stock order. Receptionists and vets use it at the desk and in the consulting room, the practice manager uses it for stock, and it replaces the visit spreadsheet and the paper stock book.',
      questions: [
        'What is the total for visit 103?',
        'Which visits has Biscuit had, and what was done at each?',
        'Which stock items are at or below their reorder level, and who supplies them?',
        'Which orders have been placed but not yet received?',
        'How many vaccinations did each vet give this month?',
      ],
      checklist: [
        { text: 'Every Must requirement (UR-01, UR-02, UR-03, UR-05, UR-06, UR-07) is supported by the design', done: true },
        { text: 'Every rule BR-01 to BR-09 has a stated enforcement point', done: true },
        { text: 'All five questions can be answered from the tables', done: true },
      ],
    },
    modeling: {
      considered: 'Entity-relationship model; UML class diagram; dimensional model',
      chosen: 'Entity-relationship model, normalized to 3NF',
      reason: 'The target is a relational DBMS and the work is mostly recording visits and stock movements, so every entity maps directly to a table. A dimensional model was rejected: the owner’s reports are simple totals, and a warehouse would add complexity with no benefit.',
      notation: 'Crow’s foot',
    },
    candidates: [
      { candidate: 'Owner', decision: 'Entity', reason: 'Own identity and several facts', ref: 'UR-01' },
      { candidate: 'Pet', decision: 'Entity', reason: 'Has its own history; one owner, many visits', ref: 'UR-01, BR-01' },
      { candidate: 'Visit', decision: 'Entity', reason: 'One pet, one vet, one date', ref: 'UR-02, UR-03' },
      { candidate: 'Treatment (price list)', decision: 'Entity', reason: 'Kept once, so a price change is made once', ref: 'UR-03' },
      { candidate: 'Treatment given at a visit', decision: 'Entity (junction)', reason: 'Records what was given and how many', ref: 'UR-02, BR-03' },
      { candidate: 'Vet', decision: 'Entity', reason: 'Named on visits', ref: 'BR-02, Q5' },
      { candidate: 'Supplier, Stock item, Stock order', decision: 'Entities', reason: 'Needed for reordering', ref: 'UR-05, UR-06' },
      { candidate: 'Species', decision: 'Attribute', reason: 'A single fact about a pet; nothing hangs off it', ref: 'UR-01' },
      { candidate: 'Visit total', decision: 'Left out', reason: 'Derived from the lines and prices', ref: 'UR-03' },
      { candidate: 'Appointments', decision: 'Left out', reason: 'Out of scope (0.1); recorded as a Won’t requirement', ref: 'UR-09' },
    ],
    decisions: [
      { decision: 'The visit spreadsheet', options: 'Keep one wide table, or normalize', choice: 'Split into owner, pet, vet, visit, treatment and visit lines', reason: 'It broke 2NF and 3NF: an owner’s phone was repeated on every visit row' },
      { decision: 'Treatment key', options: 'A generated number, or the clinic’s code', choice: 'treatment_code', reason: 'The codes are already printed on invoices and never change' },
      { decision: 'Visit total', options: 'Store it, or calculate it', choice: 'Calculate it', reason: 'It is derived from the lines and prices' },
      { decision: 'Price at the time of the visit', options: 'Store on each line, or use the price list', choice: 'Use the price list (A-2)', reason: 'Prices are fixed for now; add price_charged to the lines before prices change' },
      { decision: 'Reorder rule', options: 'Constraint, or application', choice: 'Application report', reason: 'A constraint can’t act on a level being reached' },
      { decision: 'Corrected orders', options: 'Overwrite, or link the new order to the old', choice: 'replaces_order_id', reason: 'Keeps the history of what was ordered' },
    ],
    summary: 'I began by listing the clinic’s stakeholders and took eight requirements and nine rules from the brief. I chose an entity-relationship model because the target is a relational DBMS with transactional work. The visit spreadsheet failed 2NF and 3NF, so I split it into owner, pet, vet, visit, treatment and the visit lines, which also resolves the visit–treatment many-to-many. The stock tables were already in 3NF. I assumed prices stay fixed until the price list changes, and recorded that as A-2.',
    trace: [
      { item: 'G1, O1.1, UR-01', how: 'An owner’s details are stored once and every pet points to them', where: 'owner; pet.owner_id' },
      { item: 'UR-02', how: 'Each treatment given is a line with a quantity', where: 'visit_sheet (visit_id, treatment_code, quantity)' },
      { item: 'G2, UR-03, Q1', how: 'A visit’s total joins its lines to the price list', where: 'visit_sheet ⋈ treatment, SUM(unit_price × quantity)' },
      { item: 'UR-04, Q2', how: 'A pet’s visits and their lines', where: 'visit.pet_id; visit_sheet' },
      { item: 'G3, UR-05, Q3', how: 'Items at or below their level, with their supplier', where: 'stock_item ⋈ supplier WHERE on_hand <= reorder_at' },
      { item: 'UR-06, Q4', how: 'Orders with no arrival date yet', where: 'stock_order WHERE received_on IS NULL' },
      { item: 'Q5', how: 'Treatments given, counted per vet for the month', where: 'visit ⋈ visit_sheet, GROUP BY visit.vet_id' },
      { item: 'UR-07', how: 'Not enforced by the tables', where: 'Staff-only accounts in the DBMS or the app' },
      { item: 'UR-08', how: 'Not enforced by the tables', where: 'Nightly backup job, run by the IT contractor' },
      { item: 'BR-01', how: 'Every pet has an owner', where: 'pet.owner_id, NOT NULL, FK' },
      { item: 'BR-02, BR-05', how: 'A visit must name its pet and vet; a stock item its supplier', where: 'visit.pet_id, visit.vet_id, stock_item.supplier_id: NOT NULL, FK' },
      { item: 'BR-03, BR-04', how: 'One line per treatment per visit, with a real quantity and price', where: 'visit_sheet primary key (visit_id, treatment_code); CHECKs on quantity and unit_price' },
      { item: 'BR-06', how: 'Stock on hand cannot go below zero', where: 'CHECK on stock_item.on_hand' },
      { item: 'BR-09', how: 'No two suppliers share an email', where: 'UNIQUE on supplier.email' },
      { item: 'BR-07', how: 'No order arrives before it was placed', where: 'CHECK on stock_order.received_on' },
      { item: 'BR-08', how: 'Reorder at the level: application report, not a constraint', where: 'Daily query on stock_item' },
    ],
    schemaGaps: 'UR-07 (staff-only access) needs database accounts or the application. UR-08 (backups) is an operations task.',
    gaps: 'Before the clinic changes a price, add price_charged to the visit lines (assumption A-2). Appointment booking could be a later project.',
    sources: [
      'Watt, A. Database Design, 2nd ed., chapters 11 and 12 (BCcampus).',
      'Redgate, Normalization in Relational Databases: 1NF, 2NF, and 3NF.',
    ],
    notes: {
      '0.1': 'Version 1.0 covers the first build. The original request is the clinic owner’s own description from the first meeting.',
      '0.2': 'Receptionists and vets use the data most but have the least say over the budget, so every requirement is checked with them as well as with the owner.',
      '1.1': 'G1 and G2 come from the owner, G3 from the practice manager. Each objective is written so that one query can prove it.',
      '1.2': 'UR-09 is recorded as Won’t so that a later version can pick it up without arguing scope again. Only staff log in, so the roles are staff roles; pet owners never use the database directly.',
      '1.3': 'BR-08 is a business process, not a data rule: no constraint can make someone reorder stock, so a daily report meets it instead.',
      '1.4': 'Q5 is the owner’s question about vaccinations. Counting visit lines per vet answers it, so it needs no extra table.',
      '2.1': 'The same model could be drawn as a UML class diagram for the developer; nothing in the design depends on the notation.',
      '2.2': 'Species stays a column of pet for now. If the clinic later wants vaccine schedules by species, it becomes a table of its own.',
      '2.3': 'The example values come from the clinic’s visit sheet, with the names changed.',
      '3.1': 'The draft keeps the visit sheet as the clinic keeps it today, so the change made in 3.5 can be seen.',
      '3.2': 'Treatment is keyed by the clinic’s own codes (see the decision log in 4.2); every other table uses a generated number.',
      '3.3': 'stock_order.replaces_order_id is optional: only a corrected order points back to the order it replaces.',
      '3.4': 'Money is DECIMAL(8,2) so totals add up to the penny, and dates are DATE, not text, so they sort and compare correctly.',
      '3.5': 'The visit sheet is the clinic’s spreadsheet as it is today; the stock tables were designed in 3NF from the start.',
      '4.1': 'Build from the final ERD. The draft in 3.1 is kept only to show where the split came from.',
      '4.2': 'Any decision here can be revisited; A-2 (fixed prices) is the one most likely to change.',
      '4.3': 'UR-07 and UR-08 are met outside the tables, by database accounts and a backup job; the list below says which.',
    },
  }
}

export function exampleDesign() {
  return { tables: [visitSheet(), ...stock()], docData: exampleDocData() }
}
