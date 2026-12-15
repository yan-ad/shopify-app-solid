import {assertBunRuntime} from '../runtime';
assertBunRuntime(typeof process === 'undefined' ? undefined : process);

export {testConfig} from './test-config';
export type {TestConfig, TestOverridesArg} from './test-config';
