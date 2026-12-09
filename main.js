const firstNumber = 12;
const secondNumber = 4;
const operator = "+";

function calculate(a, b, op) {
    if (typeof a !== "number" || typeof b !== "number" || Number.isNaN(a) || Number.isNaN(b)) {
        return "Error";
    }

    switch (op) {
        case "+":
            return a + b;
        case "-":
            return a - b;
        case "*":
            return a * b;
        case "/":
            if (b === 0) {
                return "Error";
            }
            return a / b;
        default:
            return "Error";
    }
}

const result = calculate(firstNumber, secondNumber, operator);
console.log("result:", result);