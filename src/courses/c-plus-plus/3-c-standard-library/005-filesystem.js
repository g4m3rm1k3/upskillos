const lesson = {
  id: "cpp-2-005",
  slug: "filesystem",
  chapter: "cpp-2",
  order: 5,
  title: "Filesystem",
  subtitle: "std::filesystem — paths, directories, file queries, copy/move/rename",
  tags: ["c++", "cpp", "filesystem", "path", "directory_iterator", "create_directories", "copy_file", "C++17"],
  aliases: [
    "c++ filesystem",
    "c++ path",
    "c++ directory iteration",
    "c++ create directory",
    "c++ copy file",
    "c++ std::filesystem",
  ],

  hook: `Before C++17, portable filesystem operations required platform-specific APIs or third-party libraries. \`std::filesystem\` brings a unified, portable interface: path manipulation, directory traversal, file queries, copy/move/rename — all with the same code on Windows, macOS, and Linux.`,

  mentalModel: [
    "**`fs::path` is an immutable value representing a filesystem path.** It's not a string — it understands separators, extensions, stems, and parent directories. Use `/` to append components (`p / \"subdir\" / \"file.txt\"`). Use `+` to concatenate without separator (`p += \".bak\"`).",
    "**`directory_iterator` and `recursive_directory_iterator` yield `directory_entry` objects.** Each entry has `.path()`, `.is_regular_file()`, `.is_directory()`, `.file_size()`. `directory_iterator` traverses one level; `recursive_directory_iterator` descends into subdirectories.",
    "**Filesystem operations throw `filesystem_error` on failure.** Use `fs::exists()` before operations to check. Or use the `error_code` overloads: `fs::copy_file(src, dst, ec)` — `ec` is set on failure instead of throwing. Use error_code variants in performance-critical or recoverable error paths.",
  ],

  intuition: {
    prose: [
      "**`fs::path` / operator builds portable paths.** `path(\"a\") / \"b\" / \"c.txt\"` produces `a/b/c.txt` (or `a\\b\\c.txt` on Windows). Never concatenate path strings with `+` or `string` — you'll break on Windows. Always use `/` for directory-level joins.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Path decomposition — run it then explore:**\n\n- Try `p.root_path()` and `p.root_name()` — what do they return on this system?\n- `p.replace_extension(\".csv\")` — what's the new path?\n- Build a path dynamically: `fs::path base = \"/home/user\"; base /= \"projects\"; base /= \"main.cpp\"`.\n- `p.is_absolute()` vs `fs::path(\"relative/path\").is_absolute()` — difference?",
        props: {
          program: "filesystem/path",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Directories and file info — run it then explore:**\n\n- `fs::create_directory(\"a/b\")` on non-existent parent — throws? (yes, use create_directories)\n- After `remove_all`, check `fs::exists` — verify the directory is gone.\n- `fs::space(\".\")` — returns available, free, and capacity of the filesystem.\n- `fs::last_write_time(logfile)` — when was the file last modified?",
        props: {
          program: "filesystem/dir",
        },
      },
    ],
  },

  rigor: {
    prose: [
      "**`recursive_directory_iterator` can follow symlinks.** By default it doesn't follow symlinks (to avoid loops). Use `fs::directory_options::follow_directory_symlink` as an option. For cycle detection when you do follow symlinks, track visited inodes.",
      "**`fs::rename` is atomic on most filesystems when source and destination are on the same volume.** It's the portable equivalent of `mv`. Cross-volume rename may copy-then-delete. `fs::copy_file` is always non-atomic. For transactional file operations (write to temp, then rename), rename gives you atomic swap.",
    ],
    visualizations: [
      {
        id: "CppLab",
        mathBridge: "**Directory listing — run it then explore:**\n\n- Filter only directories: `e.is_directory()` — list only folders.\n- Get file sizes during traversal: `e.file_size()` — total directory size.\n- `directory_entry` caches attributes — calling `e.file_size()` is cheaper than `fs::file_size(e.path())`.\n- Sort the entries alphabetically: collect into vector, then `std::sort`.",
        props: {
          program: "filesystem/dirlist",
        },
      },
      {
        id: "CppLab",
        mathBridge: "**Copy, rename, relative paths — run it then explore:**\n\n- `copy_file` without `overwrite_existing` — what happens if dst exists? (throws)\n- `fs::rename` across directories — does it move the file? (yes)\n- `fs::equivalent(a, b)` returns true if both point to the same filesystem object (even via different paths/symlinks).\n- `fs::relative(target, base)` — try paths that share no common prefix.",
        props: {
          program: "filesystem/path-ops",
        },
      },
      { id: 'CppPractice', props: { practice: 'filesystem' } },
    ],
    callouts: [
      {
        type: "warning",
        title: "Filesystem operations can throw — always handle errors",
        body: "`fs::remove(path)` throws `filesystem_error` if it fails (e.g., permission denied). Either use try/catch or the `error_code` overload: `fs::remove(path, ec)`. Check `if (ec)` before continuing. Never assume filesystem operations succeed silently.",
      },
      {
        type: "tip",
        title: "Use / for path joining, not string concatenation",
        body: "`path(\"a\") / \"b\"` correctly inserts the platform separator. `\"a\" + \"/\" + \"b\"` breaks on Windows where the separator is `\\`. Always use `fs::path` and `/` for portable code.",
      },
    ],
  },

  examples: [
    {
      title: "Find all files with a given extension recursively",
      language: 'cpp',
      code: `#include <filesystem>
#include <vector>
namespace fs = std::filesystem;

std::vector<fs::path> findByExtension(const fs::path& root, std::string_view ext) {
    std::vector<fs::path> result;
    std::error_code ec;
    for (const auto& entry : fs::recursive_directory_iterator(root, ec)) {
        if (ec) break;  // handle permission errors gracefully
        if (entry.is_regular_file() && entry.path().extension() == ext)
            result.push_back(entry.path());
    }
    return result;
}

// auto headers = findByExtension("/home/user/project", ".h");`,
    },
    {
      title: "Atomic file write with rename",
      language: 'cpp',
      code: `#include <filesystem>
#include <fstream>
namespace fs = std::filesystem;

// Write to temp file, then atomically replace target
void atomicWrite(const fs::path& target, const std::string& content) {
    fs::path tmp = target;
    tmp += ".tmp";

    {
        std::ofstream out(tmp);
        if (!out) throw std::runtime_error("Cannot write temp file");
        out << content;
    }  // file closed here

    fs::rename(tmp, target);  // atomic on same filesystem
}

// If the process dies during write, target is either old or new — never partial`,
    },
  ],

  challenges: [
    {
      difficulty: "easy",
      problem:
        "Write a program that creates a directory structure `backup/2024/jan/` using `create_directories`, writes 3 files into it, then uses `recursive_directory_iterator` to print all files with their sizes. Clean up with `remove_all`.",
      hint: "`create_directories(\"backup/2024/jan\")`. Write files with `ofstream`. Use `recursive_directory_iterator` and `entry.file_size()` (faster than `fs::file_size(entry.path())`).",
      walkthrough: [
        "fs::create_directories(\"backup/2024/jan\")",
        "Write 3 files with ofstream into that directory",
        "Loop recursive_directory_iterator, print path + file_size for regular files",
        "fs::remove_all(\"backup\")",
      ],
    },
    {
      difficulty: "medium",
      problem:
        "Implement a `du` (disk usage) function: given a directory path, recursively sum the sizes of all regular files and return the total in bytes. Handle permission errors gracefully using `error_code` overloads (skip directories you can't read). Test with a directory you create.",
      hint: "`recursive_directory_iterator(path, ec)`. In the loop: `if (ec) { ec.clear(); continue; }`. Use `entry.file_size()` with an `error_code` parameter.",
      walkthrough: [
        "uintmax_t total = 0; error_code ec;",
        "for (auto& e : recursive_directory_iterator(path, ec))",
        "  if (e.is_regular_file()) { auto sz = e.file_size(ec); if (!ec) total += sz; }",
        "return total;",
      ],
    },
  ],

  quiz: [
    {
      id: 'cpp-2-005-quiz-1',
      type: 'choice',
      text: 'What is the difference between `fs::path p = "a"; p += "b"` and `p /= "b"`?',
      options: [
        'They produce the same result',
        '+= appends the string directly (\'ab\'); /= appends with a path separator (\'a/b\')',
        '/= creates a directory; += just modifies the string',
        '+= is for files; /= is for directories',
      ],
      answer: '+= appends the string directly (\'ab\'); /= appends with a path separator (\'a/b\')',
      hints: ['One works on text, the other knows about folders.'],
      explanation: '`+=` concatenates at the string level — no separator is added. `p += ".bak"` gives `a.bak`. `/=` (and the `/` operator) appends with the platform path separator: `p /= "b"` gives `a/b` (or `a\\b` on Windows). Always use `/` for joining path components.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-2-005-quiz-2',
      type: 'choice',
      text: 'What does `fs::create_directories("a/b/c")` do if `a/b` doesn\'t exist?',
      options: [
        'Throws an error because the parent doesn\'t exist',
        'Creates a, a/b, and a/b/c',
        'Creates only a/b/c, leaving a and a/b as-is',
        'Returns false without creating anything',
      ],
      answer: 'Creates a, a/b, and a/b/c',
      hints: ['The name is plural.'],
      explanation: '`create_directories` (plural) creates all missing intermediate directories in the path — equivalent to `mkdir -p`. `create_directory` (singular) only creates the final component and throws if the parent doesn\'t exist.',
      reviewSection: 'intuition',
    },
    {
      id: 'cpp-2-005-quiz-3',
      type: 'choice',
      text: 'What is the advantage of `fs::rename` for atomic file replacement?',
      options: [
        'rename is faster than copy+delete',
        'On the same filesystem, rename is atomic',
        'rename doesn\'t require filesystem permissions',
        'rename preserves file timestamps',
      ],
      answer: 'On the same filesystem, rename is atomic',
      hints: ['Think of another program reading the file at that very moment.'],
      explanation: 'On most filesystems (same volume), `rename` is atomic — it replaces the target in a single system call. If the process crashes mid-write, the target is either the old file or the new file. This is why the pattern \'write to temp, then rename\' is used for safe file updates.',
      reviewSection: 'rigor',
    },
    {
      id: 'cpp-2-005-quiz-4',
      type: 'choice',
      text: 'How do you handle permission errors in `recursive_directory_iterator` without throwing?',
      options: [
        'Use try/catch inside the loop',
        'Pass a std::error_code to the iterator constructor; check and clear ec in the loop',
        'Check fs::exists on every path first',
        'Filesystem operations never throw — they always return error codes',
      ],
      answer: 'Pass a std::error_code to the iterator constructor; check and clear ec in the loop',
      hints: ['Filesystem functions come in two kinds: one throws, the other fills in a variable.'],
      explanation: 'Pass `std::error_code ec` to the constructor: `recursive_directory_iterator(path, ec)`. Check `if (ec)` after each increment to detect and handle errors without exceptions. Use `ec.clear()` to reset and continue. Alternatively, C++17 `directory_options::skip_permission_denied` skips inaccessible directories automatically.',
      reviewSection: 'rigor',
    },
  ],
};

export default lesson;
