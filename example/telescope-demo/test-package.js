// Simple test script to verify the Telescope package is working
const { init, captureException, captureMessage, addBreadcrumb } = require('@ultron.studio/telescope');

console.log('🔭 Testing Telescope package...');

// Initialize Telescope
const telescope = init({
  dsn: 'console://test',
  environment: 'test',
  debug: true
});

console.log('✅ Telescope initialized successfully');

// Test error capture
try {
  throw new Error('Test error from package verification');
} catch (error) {
  captureException(error);
  console.log('✅ Error captured successfully');
}

// Test message capture
captureMessage('Test message from package verification', 'info');
console.log('✅ Message captured successfully');

// Test breadcrumb
addBreadcrumb({
  type: 'custom',
  category: 'test',
  message: 'Test breadcrumb from package verification'
});
console.log('✅ Breadcrumb added successfully');

console.log('🎉 All tests completed! Check the console output above for Telescope events.');
