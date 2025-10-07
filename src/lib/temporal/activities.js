"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractFiles = extractFiles;
exports.scanFiles = scanFiles;
exports.calculateScore = calculateScore;
// lib/temporal/activities.ts
var promises_1 = require("fs/promises");
var path_1 = require("path");
var patterns_1 = require("../patterns");
function extractFiles(codebaseId) {
    return __awaiter(this, void 0, void 0, function () {
        var dir, files;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    dir = (0, path_1.join)(process.cwd(), 'temp', codebaseId);
                    return [4 /*yield*/, getFiles(dir, dir)];
                case 1:
                    files = _a.sent();
                    return [2 /*return*/, {
                            fileCount: files.length,
                            files: files,
                        }];
            }
        });
    });
}
function getFiles(dir, baseDir) {
    return __awaiter(this, void 0, void 0, function () {
        var files, entries, _i, entries_1, entry, fullPath, _a, _b, _c;
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    files = [];
                    return [4 /*yield*/, (0, promises_1.readdir)(dir, { withFileTypes: true })];
                case 1:
                    entries = _d.sent();
                    _i = 0, entries_1 = entries;
                    _d.label = 2;
                case 2:
                    if (!(_i < entries_1.length)) return [3 /*break*/, 7];
                    entry = entries_1[_i];
                    fullPath = (0, path_1.join)(dir, entry.name);
                    if (!entry.isDirectory()) return [3 /*break*/, 5];
                    if (!(!entry.name.startsWith('.') && entry.name !== 'node_modules')) return [3 /*break*/, 4];
                    _b = (_a = files.push).apply;
                    _c = [files];
                    return [4 /*yield*/, getFiles(fullPath, baseDir)];
                case 3:
                    _b.apply(_a, _c.concat([_d.sent()]));
                    _d.label = 4;
                case 4: return [3 /*break*/, 6];
                case 5:
                    if (/\.(tsx?|jsx?)$/.test(entry.name)) {
                        files.push({
                            path: fullPath,
                            relativePath: fullPath.replace(baseDir + '/', ''),
                        });
                    }
                    _d.label = 6;
                case 6:
                    _i++;
                    return [3 /*break*/, 2];
                case 7: return [2 /*return*/, files];
            }
        });
    });
}
function scanFiles(files) {
    return __awaiter(this, void 0, void 0, function () {
        var findings, _i, files_1, file, content, fileFindings;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    findings = [];
                    _i = 0, files_1 = files;
                    _a.label = 1;
                case 1:
                    if (!(_i < files_1.length)) return [3 /*break*/, 4];
                    file = files_1[_i];
                    return [4 /*yield*/, (0, promises_1.readFile)(file.path, 'utf-8')];
                case 2:
                    content = _a.sent();
                    fileFindings = scanFile(file.relativePath, content);
                    findings.push.apply(findings, fileFindings);
                    _a.label = 3;
                case 3:
                    _i++;
                    return [3 /*break*/, 1];
                case 4: return [2 /*return*/, findings];
            }
        });
    });
}
function scanFile(filePath, content) {
    var findings = [];
    for (var _i = 0, patterns_2 = patterns_1.patterns; _i < patterns_2.length; _i++) {
        var pattern = patterns_2[_i];
        var matches = content.matchAll(pattern.regex);
        for (var _a = 0, matches_1 = matches; _a < matches_1.length; _a++) {
            var match = matches_1[_a];
            var lineNumber = content.substring(0, match.index).split('\n').length;
            var lines = content.split('\n');
            var start = Math.max(0, lineNumber - 2);
            var end = Math.min(lines.length, lineNumber + 2);
            var snippet = lines.slice(start, end).join('\n');
            findings.push({
                pattern: pattern.name,
                severity: pattern.severity,
                category: pattern.category,
                filePath: filePath,
                lineNumber: lineNumber,
                description: pattern.description,
                suggestion: pattern.suggestion,
                codeSnippet: snippet,
            });
        }
    }
    return findings;
}
function calculateScore(findings) {
    return __awaiter(this, void 0, void 0, function () {
        var weights, score, byCategory, bySeverity, _i, findings_1, finding, getGrade;
        return __generator(this, function (_a) {
            weights = {
                critical: -25,
                high: -15,
                medium: -8,
                low: -3,
            };
            score = 100;
            byCategory = {};
            bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
            for (_i = 0, findings_1 = findings; _i < findings_1.length; _i++) {
                finding = findings_1[_i];
                score += weights[finding.severity];
                byCategory[finding.category] = (byCategory[finding.category] || 0) + 1;
                bySeverity[finding.severity] = (bySeverity[finding.severity] || 0) + 1;
            }
            score = Math.max(0, Math.min(100, score));
            getGrade = function (s) {
                if (s >= 90)
                    return 'A';
                if (s >= 80)
                    return 'B';
                if (s >= 70)
                    return 'C';
                if (s >= 60)
                    return 'D';
                return 'F';
            };
            return [2 /*return*/, {
                    overall: score,
                    grade: getGrade(score),
                    byCategory: byCategory,
                    bySeverity: bySeverity,
                }];
        });
    });
}
