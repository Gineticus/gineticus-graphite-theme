const assert = require('node:assert/strict')
const { test } = require('node:test')
const manifest = require('../package.json')
const theme = require('../' + manifest.contributes.themes[0].path)
const { colors, tokenColors, semanticTokenColors } = theme

function rgb(hex) {
  return hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255)
}

// Composite translucent highlights before calculating relative luminance.
function over(hex, background) {
  const [r, g, b, alpha = 1] = rgb(hex)
  return [r, g, b].map((value, i) => value * alpha + background[i] * (1 - alpha))
}

function luminance(color) {
  const [r, g, b] = color.map(value =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function checkContrast(label, foreground, background, minimum = 4.5) {
  const a = luminance(over(foreground, background))
  const b = luminance(background)
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  assert.ok(ratio >= minimum, `${label} has contrast ${ratio.toFixed(2)}:1, expected at least ${minimum}:1`)
}

test('Graphite keeps its reference surfaces and softer foregrounds', () => {
  const roles = {
    '#121316': ['activityBar.background', 'statusBar.background', 'editorGroupHeader.tabsBackground'],
    '#18191c': ['editor.background', 'sideBar.background'],
    '#1f2024': ['editorWidget.background', 'editor.lineHighlightBackground'],
    '#2a2c31': ['editorGroupHeader.tabsBorder', 'activityBar.activeBackground'],
    '#2b3448': ['statusBar.debuggingBackground'],
    '#a9c7ff': ['focusBorder', 'editorCursor.foreground', 'terminalCursor.foreground'],
    '#9bb7e3': ['button.background', 'textLink.foreground'],
    '#dde0e6': ['foreground', 'tab.activeForeground'],
    '#d6d9df': ['editor.foreground', 'terminal.foreground'],
    '#a0a4ad': ['descriptionForeground', 'statusBar.foreground'],
    '#dbbd85': ['editorWarning.foreground', 'editor.findMatchBorder'],
    '#90c29e': ['editorGutter.addedBackground', 'gitDecoration.addedResourceForeground'],
    '#e49590': ['editorError.foreground', 'editorGutter.deletedBackground']
  }
  for (const [hex, keys] of Object.entries(roles)) {
    for (const key of keys) assert.equal(colors[key], hex, key)
  }
})

test('the title bar blends into the frame and inactive tabs in both window states', () => {
  const strip = colors['editorGroupHeader.tabsBackground']
  for (const key of [
    'titleBar.activeBackground', 'titleBar.inactiveBackground', 'titleBar.border',
    'modernUI.shellBackground', 'modernUI.inactiveShellBackground',
    'tab.inactiveBackground', 'modernEditorTab.inactiveBackground'
  ]) {
    assert.equal(colors[key], strip, key)
  }
  assert.notEqual(colors['commandCenter.background'], strip)
})

test('the active panel tab joins the terminal like an active editor tab', () => {
  const panel = colors['panel.background']
  const strip = colors['editorGroupHeader.tabsBackground']
  assert.equal(panel, colors['editor.background'])
  assert.equal(colors['terminal.background'], panel)
  assert.equal(colors['terminalCursor.background'], panel)
  assert.notEqual(panel, strip)
  for (const [state, background] of [['active', panel], ['inactive', strip]]) {
    const label = colors['panelTitle.' + state + 'Foreground']
    assert.equal(label, colors['tab.' + state + 'Foreground'])
    checkContrast(state + ' panel tab', label, rgb(background))
  }
})

test('active editor tabs meet the editor without a different fill', () => {
  for (const key of [
    'tab.activeBackground', 'tab.unfocusedActiveBackground',
    'modernEditorTab.activeBackground', 'modernEditorTab.activeHoverBackground'
  ]) {
    assert.equal(colors[key], colors['editor.background'], key)
  }
  for (const key of ['tab.activeBorderTop', 'tab.unfocusedActiveBorderTop']) {
    assert.equal(colors[key], colors['editorGroupHeader.tabsBorder'], key)
  }
  for (const state of ['active', 'hover', 'activeHover']) {
    const key = 'modernEditorTab.' + state
    assert.equal(colors[key + 'ActionBackground'], colors[key + 'Background'], key)
  }
})

test('active tabs and activity icons keep light labels and neutral hover colors', () => {
  for (const component of ['tab', 'activityBar', 'activityBarTop', 'modernTab', 'modernEditorTab', 'modernActivityBarItem']) {
    const foreground = component.startsWith('activityBar') ? 'foreground' : 'activeForeground'
    assert.equal(colors[component + '.' + foreground], colors.foreground, component)
  }
  for (const component of ['tab', 'modernTab', 'modernEditorTab', 'modernActivityBarItem']) {
    assert.equal(colors[component + '.hoverBackground'], '#1f2024', component)
  }
})

test('focused rows stay graphite and are distinct from hover and inactive selection', () => {
  for (const key of ['list.activeSelectionBackground', 'list.focusBackground', 'peekViewResult.selectionBackground']) {
    assert.equal(colors[key], '#32343a', key)
  }
  for (const key of ['quickInputList.focusBackground', 'editorSuggestWidget.selectedBackground', 'menu.selectionBackground']) {
    assert.equal(colors[key], '#3b3e45', key)
  }
  const states = ['sideBar.background', 'list.hoverBackground', 'list.inactiveSelectionBackground', 'list.activeSelectionBackground']
  for (const [i, key] of states.entries()) {
    if (i) assert.ok(luminance(rgb(colors[key])) > luminance(rgb(colors[states[i - 1]])), key)
  }
  checkContrast('Keyboard focus', colors['list.focusOutline'], rgb(colors['list.focusBackground']), 3)
})

test('Git-ignored entries are dimmer than ordinary files and remain readable', () => {
  const ignored = colors['gitDecoration.ignoredResourceForeground']
  const sidebar = rgb(colors['sideBar.background'])
  const label = over(ignored, sidebar)
  assert.equal(ignored, '#eceef28f')
  assert.ok(luminance(label) < luminance(over(colors['sideBar.foreground'], sidebar)))
  checkContrast('Ordinary and ignored files', colors['sideBar.foreground'], label, 1.9)
  checkContrast('Ignored file', ignored, sidebar)
  for (const state of ['hover', 'focus', 'activeSelection', 'inactiveSelection']) {
    checkContrast('Ignored file on ' + state, ignored, rgb(colors['list.' + state + 'Background']))
  }
})

test('secondary Git gutter marks remain visible and distinct from primary marks', () => {
  for (const change of ['added', 'modified', 'deleted']) {
    const primary = colors[`editorGutter.${change}Background`]
    const secondary = colors[`editorGutter.${change}SecondaryBackground`]
    const gutter = rgb(colors['editorGutter.background'])
    assert.equal(secondary.slice(0, 7), primary)
    assert.ok(luminance(over(secondary, gutter)) < luminance(rgb(primary)))
    checkContrast(change, secondary, gutter, 3)
  }
})

test('ordinary code is softer than active UI labels in both highlighting modes', () => {
  const text = colors['editor.foreground']
  assert.equal(text, '#d6d9df')
  assert.ok(luminance(rgb(text)) < luminance(rgb(colors.foreground)))
  assert.equal(semanticTokenColors.parameter, text)
  assert.equal(semanticTokenColors.property, text)
  for (const selector of ['variable.other', 'variable.parameter', 'meta.object-literal.key', 'source.python variable.parameter.function.language']) {
    const rule = tokenColors.find(rule => [rule.scope].flat().includes(selector))
    assert.equal(rule?.settings.foreground, text, selector)
  }
})

test('syntax accents stay below the main text in luminance and match the terminal palette', () => {
  const text = luminance(rgb(colors['editor.foreground']))
  const roles = {
    keyword: 'ansiBlue', namespace: 'ansiBrightBlue', type: 'ansiYellow', string: 'ansiGreen'
  }
  for (const [type, ansi] of Object.entries(roles)) {
    assert.equal(semanticTokenColors[type], colors['terminal.' + ansi], type)
  }
  for (const { name, settings } of tokenColors) {
    if (settings.foreground) assert.ok(luminance(rgb(settings.foreground)) <= text, name)
  }
  for (const [key, color] of Object.entries(colors)) {
    if (!key.startsWith('terminal.ansi') || key === 'terminal.ansiBlack') continue
    checkContrast(key, color, rgb(colors['terminal.background']))
  }
})

test('comments and their delimiters use the same muted gray', () => {
  for (const scope of ['comment', 'punctuation.definition.comment', 'punctuation.start.definition.comment', 'punctuation.end.definition.comment']) {
    const rule = tokenColors.find(rule => [rule.scope].flat().includes(scope))
    assert.equal(rule?.settings.foreground, '#959aa4', scope)
  }
})

test('semantic tokens agree with their TextMate fallbacks', () => {
  const pairs = {
    type: 'entity.name.type',
    class: 'entity.name.class',
    function: 'entity.name.function',
    parameter: 'variable.parameter',
    number: 'constant.numeric',
    string: 'string',
    keyword: 'keyword',
    enumMember: 'variable.other.enummember',
    namespace: 'entity.name.namespace'
  }
  for (const [semantic, selector] of Object.entries(pairs)) {
    const rule = tokenColors.find(rule => [rule.scope].flat().includes(selector))
    assert.ok(rule, selector)
    assert.equal(semanticTokenColors[semantic], rule.settings.foreground, semantic)
  }
})

test('theme metadata, color formats and unique TextMate selectors', () => {
  assert.equal(theme.name, manifest.contributes.themes[0].label)
  assert.equal(theme.semanticHighlighting, true)
  for (const [key, color] of Object.entries(colors)) {
    assert.match(color, /^#[\da-f]{6}([\da-f]{2})?$/i, key)
  }
  const seen = new Set()
  for (const { name, scope } of tokenColors) {
    for (const selector of [scope].flat()) {
      assert.ok(selector.trim(), name)
      assert.ok(!seen.has(selector), `Duplicate selector: ${selector}`)
      seen.add(selector)
    }
  }
})

test('syntax remains readable on selection, search, debug, diff and merge backgrounds', () => {
  const syntax = tokenColors.map(rule => [rule.name, rule.settings.foreground])
  for (const [type, style] of Object.entries(semanticTokenColors)) {
    syntax.push([type, typeof style === 'string' ? style : style.foreground])
  }
  const editor = rgb(colors['editor.background'])
  const current = over(colors['editor.lineHighlightBackground'], editor)
  const backgrounds = {
    editor, current,
    selection: over(colors['editor.selectionBackground'], editor),
    currentSelection: over(colors['editor.selectionBackground'], current),
    inactiveSelection: over(colors['editor.inactiveSelectionBackground'], current)
  }
  for (const key of [
    'editor.wordHighlightBackground', 'editor.wordHighlightStrongBackground',
    'editor.hoverHighlightBackground', 'editor.snippetTabstopHighlightBackground',
    'editor.stackFrameHighlightBackground', 'editor.focusedStackFrameHighlightBackground',
    'editorGroup.dropBackground', 'editorBracketMatch.background', 'peekViewEditor.matchHighlightBackground',
    'merge.currentHeaderBackground', 'merge.incomingHeaderBackground', 'merge.commonHeaderBackground'
  ]) {
    backgrounds[key] = over(colors[key], current)
  }
  for (const [lineKey, wordKey] of [
    ['diffEditor.insertedLineBackground', 'diffEditor.insertedTextBackground'],
    ['diffEditor.removedLineBackground', 'diffEditor.removedTextBackground'],
    ['mergeEditor.change.background', 'mergeEditor.change.word.background'],
    ['mergeEditor.changeBase.background', 'mergeEditor.changeBase.word.background']
  ]) {
    for (const [name, base] of Object.entries({ editor, current })) {
      backgrounds[wordKey + ' on ' + name] = over(colors[wordKey], over(colors[lineKey], base))
    }
  }
  for (const [name, color] of syntax) {
    if (color === undefined) continue // A style-only rule inherits its foreground.
    assert.match(color, /^#[\da-f]{6}$/i, name)
    for (const [key, background] of Object.entries(backgrounds)) {
      checkContrast(`${name} on ${key}`, color, background)
    }
  }
})

test('workbench text and keyboard focus remain visible', () => {
  for (const [name, foreground] of Object.entries(colors)) {
    if (!/foreground$/i.test(name)) continue
    const key = name.replace(/foreground$/, 'background').replace(/Foreground$/, 'Background')
    if (colors[key]?.length === 7) checkContrast(name, foreground, rgb(colors[key]))
  }
  for (const [name, key] of [
    ['input.placeholderForeground', 'input.background'],
    ['editorCodeLens.foreground', 'editor.background'],
    ['editorLineNumber.foreground', 'editor.background'],
    ['editorLineNumber.activeForeground', 'editor.lineHighlightBackground'],
    ['button.foreground', 'button.hoverBackground'],
    ['button.secondaryForeground', 'button.secondaryHoverBackground'],
    ['editorSuggestWidget.focusHighlightForeground', 'editorSuggestWidget.selectedBackground'],
    ['list.focusHighlightForeground', 'list.focusBackground']
  ]) {
    checkContrast(name, colors[name], rgb(colors[key]))
  }
  for (const key of ['sideBar.background', 'editor.background', 'input.background', 'list.focusBackground']) {
    checkContrast(`Focus on ${key}`, colors.focusBorder, rgb(colors[key]), 3)
  }
})

test('current search result stands out from other matches without hiding text', () => {
  const active = colors['editor.findMatchBackground']
  for (const key of ['editor.background', 'editor.lineHighlightBackground', 'editor.selectionBackground']) {
    const base = over(colors[key], rgb(colors['editor.background']))
    const match = over(colors['editor.findMatchHighlightBackground'], base)
    checkContrast('Other matches on ' + key, colors['editor.findMatchHighlightForeground'], match)
    checkContrast('Current match on ' + key, colors['editor.findMatchForeground'], over(active, base))
    checkContrast('Current vs other matches on ' + key, active, match, 3)
  }
  const peek = over(colors['peekViewResult.matchHighlightBackground'], rgb(colors['peekViewResult.selectionBackground']))
  checkContrast('Selected Peek match', colors['peekViewResult.selectionForeground'], peek)
  checkContrast('Quick Open match', colors['list.focusHighlightForeground'], rgb(colors['quickInputList.focusBackground']))
})

test('editor and terminal states have distinct colors', () => {
  for (const keys of [
    ['editor.selectionBackground', 'editor.inactiveSelectionBackground', 'editor.selectionHighlightBackground'],
    ['editor.findMatchBackground', 'editor.findMatchHighlightBackground'],
    ['terminal.findMatchBackground', 'terminal.findMatchHighlightBackground'],
    ['editorIndentGuide.background1', 'editorIndentGuide.activeBackground1'],
    ['scrollbarSlider.background', 'scrollbarSlider.hoverBackground', 'scrollbarSlider.activeBackground'],
    ['merge.currentContentBackground', 'merge.incomingContentBackground'],
    ['diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground']
  ]) {
    assert.ok(keys.every(key => colors[key]), keys.join(', '))
    assert.equal(new Set(keys.map(key => colors[key])).size, keys.length, keys.join(', '))
  }
  const ansi = Object.keys(colors).filter(key => key.startsWith('terminal.ansi'))
  assert.equal(new Set(ansi.map(key => colors[key])).size, 16)
})
