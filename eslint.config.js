import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'server.ts', 'python_backend/**/*', 'python_reference/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
