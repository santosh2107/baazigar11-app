module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest/asyncStorageMock.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*)/)',
  ],
};
