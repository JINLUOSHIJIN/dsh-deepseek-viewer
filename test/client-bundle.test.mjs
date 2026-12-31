import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

// DSH's client-modules loader fetches client.js as a classic bundle and then
// requires a synchronous __ModuleLoader__.load({ id, factory }) registration.
// A syntax error or a missing call shows up in the DSH plugin page as
// "loaded without registering ...". Guard the contract here.
test('client bundle parses and registers the DSH module id and injection', () => {
  const code = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  let definition = null
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) { definition = value },
      },
    },
  }
  new vm.Script(code, { filename: 'client.js' }).runInNewContext(sandbox)
  assert.equal(definition?.id, 'dsh-deepseek-viewer')
  assert.equal(typeof definition?.factory, 'function')

  const React = {
    createElement: (...args) => args,
    Fragment: Symbol('Fragment'),
    useState: (value) => [value, () => {}],
    useCallback: (fn) => fn,
    useEffect: () => {},
    useMemo: (fn) => fn(),
    useRef: (value) => ({ current: value }),
  }
  const clientModule = definition.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected client import: ${name}`)
  })
  assert.deepEqual([...clientModule.inject], ['slots', 'locale'])
  assert.equal(typeof clientModule.apply, 'function')
})
