module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest/asyncStorageMock.js'],
  // The first test of a file also loads React Native, which takes long on a slow computer.
  testTimeout: 120000,
  transformIgnorePatterns: ['node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*)/)'],
};
