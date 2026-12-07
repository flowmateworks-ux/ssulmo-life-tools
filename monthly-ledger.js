"use strict";

const form = document.getElementById("expense-form");
const dateField = document.getElementById("expense-date");
const amountField = document.getElementById("expense-amount");
const monthField = document.getElementById("expense-month");
const totalOutput = document.getElementById("expense-total");
const list = document.getElementById("expense-entries");
const emptyState = document.getElementById("expense-empty");
const errorOutput = document.getElementById("expense-error");
const formatter = new Intl.NumberFormat("ko-KR");

let expenses = [];
let selectedMonth;
let nextExpenseId = 1;

function localDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function parseAmount(value) {
  const amount = value.trim().replace(/\s*원$/, "");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amount)) return null;
  const won = Number(amount.replace(/,/g, ""));
  return Number.isSafeInteger(won) && won > 0 ? won : null;
}

function money(amount) {
  return formatter.format(amount) + "원";
}

function clearError() {
  errorOutput.hidden = true;
  errorOutput.textContent = "";
  dateField.removeAttribute("aria-invalid");
  amountField.removeAttribute("aria-invalid");
}

function showError(field, message) {
  field.setAttribute("aria-invalid", "true");
  errorOutput.textContent = message;
  errorOutput.hidden = false;
  field.focus();
}

function render() {
  const months = new Set(expenses.map(expense => expense.date.slice(0, 7)));
  months.add(localDate().slice(0, 7));
  months.add(selectedMonth);
  monthField.replaceChildren();
  for (const month of [...months].sort().reverse()) {
    const option = document.createElement("option");
    option.value = month;
    option.textContent = month;
    monthField.append(option);
  }
  monthField.value = selectedMonth;

  const monthlyExpenses = expenses.filter(expense => expense.date.startsWith(selectedMonth + "-"));
  monthlyExpenses.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  totalOutput.textContent = money(monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0));
  emptyState.hidden = monthlyExpenses.length > 0;
  list.replaceChildren();

  for (const expense of monthlyExpenses) {
    const entry = document.createElement("li");
    const date = document.createElement("time");
    date.dateTime = expense.date;
    date.textContent = expense.date;
    const amount = document.createElement("strong");
    amount.textContent = money(expense.amount);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "ledger-remove";
    remove.textContent = "삭제";
    remove.setAttribute("aria-label", expense.date + " " + money(expense.amount) + " 지출 삭제");
    remove.addEventListener("click", () => {
      expenses = expenses.filter(row => row.id !== expense.id);
      render();
      amountField.focus();
    });
    entry.append(date, amount, remove);
    list.append(entry);
  }
}

form.addEventListener("input", clearError);
form.addEventListener("submit", event => {
  event.preventDefault();
  clearError();
  const date = dateField.value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !dateField.validity.valid) {
    showError(dateField, "올바른 지출 날짜를 입력해 주세요.");
    return;
  }
  const amount = parseAmount(amountField.value);
  if (amount === null) {
    showError(amountField, "금액을 1원 이상의 원 단위 정수로 입력해 주세요.");
    return;
  }

  const month = date.slice(0, 7);
  const monthlyTotal = expenses.reduce((sum, expense) => {
    return sum + (expense.date.startsWith(month + "-") ? expense.amount : 0);
  }, 0);
  if (!Number.isSafeInteger(monthlyTotal + amount)) {
    showError(amountField, "월 합계가 계산 범위를 넘어갑니다. 금액을 확인해 주세요.");
    return;
  }
  expenses.push({id: nextExpenseId++, date, amount});
  selectedMonth = month;
  amountField.value = "";
  render();
  amountField.focus();
});

monthField.addEventListener("change", () => {
  selectedMonth = monthField.value;
  render();
});

function reset() {
  expenses = [];
  dateField.value = localDate();
  amountField.value = "";
  selectedMonth = dateField.value.slice(0, 7);
  clearError();
  render();
}

window.addEventListener("pageshow", event => {
  if (event.persisted) reset();
});
reset();
