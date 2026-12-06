/**
 * @file src/lib/oa/briefs/rover.ts
 * @desc Take-home brief: the grid rover navigation exercise, graded mostly on design.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const rover = define({
  id: "grid-rovers",
  title: "Grid rover navigation",
  track: "algo",
  level: "junior",
  timeLimit: 180,
  timeLabel: "about 3 hours (no stated limit)",
  summary:
    "The classic exercise: read a grid size and a list of rovers with positions, headings and command strings from a text file, and print where each ends up. It is graded as a design exercise more than an algorithm.",
  stack: ["One of a few scripting languages", "No external libraries except for tests and build"],
  sections: [
    {
      heading: "Goal",
      body: "Rovers move on a rectangular grid. Each has a position and a compass heading, and follows a string of commands: turn left, turn right, move forward one cell.",
    },
    {
      heading: "Input and output",
      items: [
        "Input comes from a text file.",
        "The first line gives the upper-right corner of the grid. The lower-left is 0,0.",
        "Then two lines per rover: its start position and heading, and its command string.",
        "Rovers run one after another, not at the same time.",
        "Output: the final position and heading of each rover, in order.",
      ],
    },
    {
      heading: "Also asked",
      items: [
        "Show that the sample input from the brief gives the expected output.",
        "A short note on your design and your assumptions.",
      ],
    },
  ],
  deliverables: ["A runnable program", "A short design note", "Tests"],
  criteria: [
    "Design",
    "Code hygiene, readability and structure",
    "Reliability and error handling",
    "Good coding practices",
    "Tests",
  ],
  aiPolicy:
    "Not stated. Ask or disclose. This exercise is widely known, so expect to be asked to change your solution live.",
  sourcePattern:
    "A long-running algorithm-flavoured design kata used as a take-home. Rewritten as a pattern.",
  scopeNote:
    "The algorithm is about forty lines. The grading is on the structure around it, the unspecified cases and the tests. Too little design and too much design both lose points.",
  ambiguities: [
    {
      id: "edge",
      question: "What happens when a move would take a rover off the grid?",
      why: "The brief does not say. Ignore the move, stop the rover, or fail the run are all defensible and give different outputs.",
      strong:
        "Chooses one, writes it in the design note, tests it, and isolates the policy in one place.",
    },
    {
      id: "collision",
      question: "Can a rover move into a cell where an earlier rover stopped?",
      why: "Rovers run in sequence, so finished rovers sit on the grid. The brief is silent.",
      strong:
        "States an assumption (allowed, or blocked) and tests it. Does not build a physics engine.",
    },
    {
      id: "bad-input",
      question:
        "How should malformed input be handled: unknown command letters, a missing line, a start position outside the grid, a negative grid size?",
      why: "Reliability and error handling are stated criteria.",
      strong:
        "Validates when parsing, fails with a message that names the line, and decides whether one bad rover aborts the whole run.",
    },
    {
      id: "format",
      question:
        "How strict is the input format: lower case, extra spaces, blank lines, a trailing newline?",
      why: "A file saved by another editor may differ slightly from the sample.",
      strong:
        "Tolerates surrounding whitespace and a trailing newline. States whether lower case is accepted.",
    },
    {
      id: "output-errors",
      question: "Where do results and errors go?",
      why: "If output is compared automatically, an error line mixed into it breaks the comparison.",
      strong:
        "Results to standard output in exactly the sample's format, errors to standard error, non-zero exit code on failure.",
    },
    {
      id: "invoke",
      question: "How is the program run and given its file?",
      why: '"Runnable" needs a command.',
      strong: "One documented command with the file path as an argument.",
    },
  ],
  scope: [
    {
      id: "core",
      feature: "Rover movement and turning, as pure functions or a small class",
      hours: 0.5,
      tier: "must",
      why: "The algorithm.",
    },
    {
      id: "parser",
      feature: "Parser for the input file with validation and line-numbered errors",
      hours: 0.6,
      tier: "must",
      why: "Reliability is judged, and parsing is where bad input arrives.",
    },
    {
      id: "cli",
      feature: "Command line entry point: file in, results out, exit codes",
      hours: 0.3,
      tier: "must",
      why: "Must be runnable.",
    },
    {
      id: "tests",
      feature: "Tests: the sample, each command, each heading, edges, bad input",
      hours: 0.75,
      tier: "must",
      why: "A stated criterion, and the required evidence that the sample passes.",
    },
    {
      id: "edge-policy",
      feature: "Explicit policy for grid edges, in one place",
      hours: 0.25,
      tier: "must",
      why: "The main unspecified case.",
    },
    {
      id: "note",
      feature: "Design note with assumptions",
      hours: 0.3,
      tier: "must",
      why: "A deliverable.",
    },
    {
      id: "collision",
      feature: "Collision policy between rovers",
      hours: 0.3,
      tier: "should",
      why: "Worth a stated assumption and one test. Not more.",
    },
    {
      id: "extensible",
      feature: "Plugin system for new commands, other grid shapes, a rover fleet manager",
      hours: 1.5,
      tier: "cut",
      why: "Speculative. Over-engineering is the best-known way to fail this kata.",
    },
    {
      id: "visual",
      feature: "A visualiser or animated output",
      hours: 1,
      tier: "cut",
      why: "Not asked, and may need libraries you are not allowed.",
    },
    {
      id: "interactive",
      feature: "Interactive mode or a web API",
      hours: 1,
      tier: "cut",
      why: "The brief says input from a file.",
    },
  ],
  decisions: [
    {
      id: "model",
      question: "How do you model heading and movement?",
      options: [
        {
          id: "table",
          label:
            "Lookup tables: left and right of each heading, and the step vector for each heading",
          when: "Four headings, three commands. Data describes it completely.",
          cost: "Almost none.",
          signals: "No conditionals to get wrong, and easy to read and extend.",
          edge: "Keep the compass order in one definition so left and right cannot disagree.",
        },
        {
          id: "math",
          label: "Headings as numbers with modular arithmetic",
          when: "You like the compactness.",
          cost: "Less readable. Negative modulo behaves differently between languages.",
          signals: "Fine if clear. A reviewer may ask about turning left from the first heading.",
          edge: "Check what your language returns for a negative number modulo four.",
        },
        {
          id: "conditionals",
          label: "Nested if or switch per heading and command",
          when: "A first draft.",
          cost: "Twelve branches, with copy-paste errors likely.",
          signals: "Works, but weak on the design criterion.",
          edge: "A swapped pair of branches passes the sample if the sample never uses that turn.",
        },
      ],
      followUp:
        "Add a command that moves the rover backwards. What changes, and which tests do you add?",
    },
    {
      id: "structure",
      question: "How much structure does a forty-line problem get?",
      options: [
        {
          id: "three-parts",
          label:
            "Three small parts: parsing, the domain (grid and rover), and the entry point that connects them",
          when: "The grading lists design, structure and tests.",
          cost: "A few files where one would run.",
          signals: "Each part is testable alone, and input format is separate from rules.",
          edge: "The domain should not know about files or text.",
        },
        {
          id: "script",
          label: "One procedural script",
          when: "Only if the brief asked for speed alone. This one does not.",
          cost: "Parsing, rules and output tangle, and tests can only run end to end.",
          signals: "Reads as not noticing that design is the first criterion.",
          edge: "It is the fastest way to the right output, which is why many submit it.",
        },
        {
          id: "enterprise",
          label: "Command pattern, factories, strategies and interfaces for everything",
          when: "Almost never at this size.",
          cost: "More code to read than the problem warrants, and more places for bugs.",
          signals: "Judgment is in doubt: patterns without a need for them.",
          edge: "Ask of each abstraction what change it makes easier. If none comes to mind, remove it.",
        },
      ],
      followUp:
        "Which class or function would you delete first if asked to halve the code, and what would you lose?",
    },
    {
      id: "edge-policy",
      question: "A command would move a rover off the grid. What does your program do?",
      options: [
        {
          id: "ignore",
          label: "Skip that move and carry on with the next command",
          when: "You read the grid as a hard boundary and prefer a result for every rover.",
          cost: "A rover may end somewhere its operator did not intend, with no signal.",
          signals: "Defensible. Better with a warning on standard error.",
          edge: "Later commands now run from a different position than the sender assumed.",
        },
        {
          id: "halt",
          label: "Stop that rover at its last valid position and report it",
          when: "You treat leaving the grid as an error for that rover only.",
          cost: "Output format needs a way to mark it without breaking comparison.",
          signals: "Shows thought about partial failure.",
          edge: "Decide whether the remaining rovers still run.",
        },
        {
          id: "reject",
          label: "Fail the whole run with an error",
          when: "You treat the input as invalid.",
          cost: "One bad command hides the results of every other rover.",
          signals: "Strict and simple. Say why strictness fits.",
          edge: "You find out only when simulating, so some output may already be printed unless you compute first and print last.",
        },
      ],
      followUp:
        "Where in your code does this policy live, and how many places change if the reviewer asks for a different one?",
    },
    {
      id: "test-shape",
      question: "What do your tests look like?",
      options: [
        {
          id: "unit-plus-sample",
          label:
            "Unit tests for turning, moving and parsing, plus one end-to-end test with the sample file",
          when: "The default that matches the criteria.",
          cost: "Half an hour or so.",
          signals: "Tests read as a specification and the sample evidence is automated.",
          edge: "Cover every heading for both turns. The sample alone will not.",
        },
        {
          id: "sample-only",
          label: "Only the sample input checked against the expected output",
          when: "Not enough here.",
          cost: "Unspecified cases and error handling stay unproven.",
          signals: 'Meets the letter of "show the sample works" and nothing more.',
          edge: "A solution can pass the sample with a wrong turn table.",
        },
        {
          id: "table-driven",
          label: "Table-driven cases: many small input and expected output pairs",
          when: "A good complement, compact and easy to extend.",
          cost: "Failures can be harder to read if cases are unnamed.",
          signals: "Efficient coverage.",
          edge: "Name each case.",
        },
      ],
      followUp: "Which test would fail if left and right were swapped for one heading only?",
    },
  ],
  traps: [
    {
      id: "over-engineered",
      text: "Layers of patterns around a tiny problem.",
      fix: "Keep the structure that makes testing and the stated cases easy. Remove the rest.",
    },
    {
      id: "under-engineered",
      text: "One script with parsing, logic and printing mixed together.",
      fix: "Separate the three so each can be tested.",
    },
    {
      id: "edge-unstated",
      text: "Leaving the grid is handled by accident (negative coordinates, a crash), not by a stated rule.",
      fix: "Decide, document and test.",
    },
    {
      id: "bad-input-crash",
      text: "Malformed input produces a stack trace.",
      fix: "Validate in the parser and print a message that names the line.",
    },
    {
      id: "sample-only",
      text: "The only evidence is the sample output.",
      fix: "Add unit tests for each heading, each command and each error.",
    },
    {
      id: "library",
      text: "A runtime dependency was added, against the rules.",
      fix: "Standard library only, except test and build tools.",
    },
    {
      id: "no-note",
      text: "No design note or list of assumptions.",
      fix: "Half a page: structure, assumptions, what you would change.",
    },
  ],
  poolTraps: ["no-run-steps", "one-commit"],
  rubric: [
    {
      id: "r-sample",
      group: "correctness",
      text: "An automated test runs the brief's sample input and matches the expected output exactly.",
      weight: 8,
    },
    {
      id: "r-unspecified",
      group: "correctness",
      text: "Grid edge, collision and malformed input each have a written rule and a test.",
      weight: 8,
    },
    {
      id: "r-size",
      group: "code quality",
      text: "The design is in proportion: every abstraction makes a named change or test easier.",
      weight: 8,
    },
    {
      id: "r-errors",
      group: "error and loading states",
      text: "Bad input gives a clear message with a line number and a non-zero exit code.",
      weight: 5,
    },
  ],
  explain: [
    {
      id: "r-extend",
      question:
        "The grid now wraps around: moving off one edge brings the rover in at the opposite one. What do you change?",
      covers:
        "The single place where position updates and bounds are decided, the tests that change, and that parsing and turning stay untouched.",
    },
    {
      id: "r-why-structure",
      question: "Why this many files and classes for such a small problem?",
      covers:
        "What each unit isolates, how the split helped testing, and what you deliberately did not abstract.",
    },
    {
      id: "r-assumption",
      question: "Which assumption of yours is a reviewer most likely to disagree with?",
      covers:
        "One of edge, collision or strictness, the alternative, and how cheap it is to switch.",
    },
  ],
});
