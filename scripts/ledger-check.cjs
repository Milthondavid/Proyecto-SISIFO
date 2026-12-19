const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const sourcePath = path.join(__dirname, '..', 'src', 'lib', 'ledger.ts');
const source = fs.readFileSync(sourcePath, 'utf8');
const output = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const compiledModule = { exports: {} };
new Function('exports', 'module', output)(compiledModule.exports, compiledModule, {
  filename: sourcePath,
});

const { reconcileDebitBalances } = compiledModule.exports;
const debit = { id: 'debito-1', name: 'Débito', bank: 'Banco', type: 'debito', amount: 100 };
const credit = { id: 'credito-1', name: 'Crédito', bank: 'Banco', type: 'credito', amount: 500 };
const expense = {
  id: 'tx-1', type: 'gasto', amount: 25, category: 'Comida', date: '2026-12-18', note: '',
  paymentMethod: 'debito', cardId: debit.id,
};
const income = { ...expense, id: 'tx-2', type: 'ingreso', amount: 10 };
const payment = {
  id: 'payment-1', cardId: credit.id, amount: 20, date: '2026-12-18',
  sourceMethod: 'debito', sourceCardId: debit.id, note: '',
};

let cards = reconcileDebitBalances([debit, credit], [], []);
assert.equal(cards.find((card) => card.id === debit.id).amount, 100, 'saldo inicial');

cards = reconcileDebitBalances(cards, [expense], []);
assert.equal(cards.find((card) => card.id === debit.id).amount, 75, 'gasto con débito');

cards = reconcileDebitBalances(cards, [income], []);
assert.equal(cards.find((card) => card.id === debit.id).amount, 110, 'edición a ingreso');

cards = reconcileDebitBalances(cards, [], []);
assert.equal(cards.find((card) => card.id === debit.id).amount, 100, 'eliminación del movimiento');

cards = reconcileDebitBalances(cards, [], [payment]);
assert.equal(cards.find((card) => card.id === debit.id).amount, 80, 'pago de crédito con débito');

cards = reconcileDebitBalances(cards, [], []);
assert.equal(cards.find((card) => card.id === debit.id).amount, 100, 'reversión del pago');
assert.equal(cards.find((card) => card.id === credit.id).amount, 500, 'límite de crédito intacto');

const migrated = reconcileDebitBalances([
  { ...debit, amount: 75 },
], [expense], []);
assert.equal(migrated[0].amount, 75, 'migración conserva el saldo actual');
assert.equal(migrated[0].openingAmount, 100, 'migración calcula saldo inicial');

console.log('ledger-check: OK');
