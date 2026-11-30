function checkBrackets(str) {
    const stack = [];

    const brackets = {
        ')': '(',
        ']': '[',
        '}': '{',
    };

    for (const sign of str) {
        if (sign === '(' || sign === '[' || sign === '{') {
            stack.push(sign);
        } else {
            if (stack.pop() !== brackets[sign]) {
                return false;
            }
        }
    }

    return stack.length === 0;
};