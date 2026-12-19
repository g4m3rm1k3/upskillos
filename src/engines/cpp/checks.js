// Checks a learner's C++ by compiling it together with a small test program. The learner's own main
// stays in the code under another name, so a check can run it too.
//
// A check is { text, hint, setup?, got, want }: `setup` is statements, `got` and `want` expressions.
// Inside them, printed(f) is what f prints, and printed(f, "typed") is the same with that typed in.
// The learner's own main is called learnerMain.

const MARK = '@@check'

const HELPERS = `
#include <algorithm>
#include <atomic>
#include <chrono>
#include <exception>
#include <functional>
#include <iostream>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
namespace checking {
template<class T> std::string show(const T& value) {
    std::ostringstream text;
    text << std::boolalpha;
    if constexpr (requires { text << value; }) text << value;
    else if constexpr (requires { value.begin(); value.end(); })
        { text << "{"; const char* comma = ""; for (const auto& item : value) { text << comma << show(item); comma = ", "; } text << "}"; }
    else text << "a value that cannot be printed";
    return text.str();
}
inline std::string escaped(const std::string& text) {
    std::string out;
    for (char c : text) { if (c == '\\n') out += "\\\\n"; else out += c; }
    return out;
}
inline std::string printed(const std::function<void()>& run, const std::string& typed = "") {
    std::ostringstream output;
    std::istringstream input(typed);
    auto* oldOut = std::cout.rdbuf(output.rdbuf());
    auto* oldIn = std::cin.rdbuf(input.rdbuf());
    std::cin.clear();
    auto restore = [&] { std::cout.rdbuf(oldOut); std::cin.rdbuf(oldIn); std::cin.clear(); };
    try { run(); } catch (...) { restore(); throw; }
    restore();
    return output.str();
}
inline void say(int number, const char* result, const std::string& got, const std::string& want) {
    std::cout << "\\n${MARK}\\t" << number << "\\t" << result << "\\t" << escaped(got) << "\\t" << escaped(want) << std::endl;
}
template<class Got, class Want> void compare(int number, const Got& got, const Want& want) {
    say(number, got == want ? "right" : "wrong", show(got), show(want));
}
template<class F> void attempt(int number, F check) {
    try { check(); }
    catch (const std::exception& e) { say(number, "threw", e.what(), ""); }
    catch (...) { say(number, "threw", "something that is not a std::exception", ""); }
}
}
`

/** The program that checks `code`: the learner's lines keep their numbers in compiler messages. */
export function buildCheckProgram(code, checks) {
  const calls = checks.map(({ setup = '', got, want }, i) =>
    `    checking::attempt(${i}, [&] { ${setup} checking::compare(${i}, ${got}, ${want}); });`)
  return [
    '#define main learnerMain',
    '#line 1 "your-code.cpp"',
    code,
    '#undef main',
    '#line 1 "checks.cpp"',
    HELPERS,
    'using checking::printed;',
    'int main() {',
    ...calls,
    '}',
    '',
  ].join('\n')
}

/** One result a check, read from what the check program printed. A check it never reached has none. */
export function readCheckResults(printed, checks) {
  const results = checks.map(() => ({ isPassed: false, problem: 'The program stopped before this check.' }))
  for (const line of printed.split('\n')) {
    if (!line.startsWith(`${MARK}\t`)) continue
    const [, number, result, got, want] = line.split('\t')
    const problem = {
      right: null,
      wrong: `Got ${got === '' ? 'nothing' : got}, but it should be ${want}.`,
      threw: `It threw an exception: ${got}`,
    }[result]
    results[Number(number)] = { isPassed: result === 'right', problem }
  }
  return results
}
