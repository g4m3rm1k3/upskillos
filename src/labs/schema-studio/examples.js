// The built-in example: a small vet clinic. One wide sheet, as the clinic keeps it, still
// to be normalized (composite key, partial and transitive dependencies, a chain three deep),
// beside a stock system that is already designed (relationships, an optional FK, CHECKs,
// defaults). Loading it and pressing "Apply the split" on the sheet walks the whole method.
import { newColumn, newTable } from './model.js'

const c = (name, extra) => newColumn(name, extra)

function visitSheet() {
  const t = newTable('visit_sheet', 40, 40)
  t.columns = [
    c('visit_id', { type: 'INTEGER', pk: true, notNull: true }),
    c('treatment_code', { type: 'VARCHAR(10)', pk: true, notNull: true }),
    c('visit_date', { type: 'DATE', notNull: true, dependsOn: ['visit_id'] }),
    c('pet_id', { type: 'INTEGER', notNull: true, dependsOn: ['visit_id'] }),
    c('pet_name', { type: 'VARCHAR(40)', dependsOn: ['pet_id'] }),
    c('species', { type: 'VARCHAR(20)', dependsOn: ['pet_id'] }),
    c('owner_id', { type: 'INTEGER', dependsOn: ['pet_id'] }),
    c('owner_name', { type: 'VARCHAR(60)', dependsOn: ['owner_id'] }),
    c('owner_phone', { type: 'VARCHAR(20)', dependsOn: ['owner_id'] }),
    c('vet_id', { type: 'INTEGER', dependsOn: ['visit_id'] }),
    c('vet_name', { type: 'VARCHAR(60)', dependsOn: ['vet_id'] }),
    c('treatment_name', { type: 'VARCHAR(60)', dependsOn: ['treatment_code'] }),
    c('unit_price', { type: 'DECIMAL(8,2)', check: 'unit_price >= 0', dependsOn: ['treatment_code'] }),
    c('quantity', { type: 'INTEGER', notNull: true, default: '1', check: 'quantity > 0' }),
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
    c('supplier_id', { type: 'INTEGER', pk: true, notNull: true }),
    c('name', { type: 'VARCHAR(60)', notNull: true }),
    c('email', { type: 'VARCHAR(120)', notNull: true, unique: true }),
  ]
  supplier.rows = [['1', 'PetMed Wholesale', 'orders@petmed.example'], ['2', 'Farm & Field', 'sales@farmfield.example']]

  const item = newTable('stock_item', 400, 520)
  item.columns = [
    c('item_id', { type: 'INTEGER', pk: true, notNull: true }),
    c('name', { type: 'VARCHAR(60)', notNull: true }),
    c('supplier_id', { type: 'INTEGER', notNull: true, fk: { table: 'supplier', column: 'supplier_id' } }),
    c('on_hand', { type: 'INTEGER', notNull: true, default: '0', check: 'on_hand >= 0' }),
    c('reorder_at', { type: 'INTEGER', notNull: true, default: '5', check: 'reorder_at >= 0' }),
  ]
  item.rows = [['1', 'Rabies vaccine', '1', '24', '10'], ['2', 'Bandage roll', '2', '60', '20']]

  const order = newTable('stock_order', 760, 520)
  order.columns = [
    c('order_id', { type: 'INTEGER', pk: true, notNull: true }),
    c('item_id', { type: 'INTEGER', notNull: true, fk: { table: 'stock_item', column: 'item_id' } }),
    c('quantity', { type: 'INTEGER', notNull: true, check: 'quantity > 0' }),
    c('ordered_on', { type: 'DATE', notNull: true, default: 'CURRENT_DATE' }),
    c('received_on', { type: 'DATE', check: 'received_on IS NULL OR received_on >= ordered_on' }),
    c('replaces_order_id', { type: 'INTEGER', fk: { table: 'stock_order', column: 'order_id' } }),
  ]
  order.rows = [['1', '1', '20', '2025-02-20', '2025-02-24', ''], ['2', '2', '40', '2025-03-01', '', '']]
  // Designed tables: their FDs were thought through (the key decides every column).
  return [supplier, item, order].map(t => ({ ...t, fdReviewed: true }))
}

export function exampleDesign() {
  return { tables: [visitSheet(), ...stock()] }
}
