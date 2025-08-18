#!/usr/bin/env node

import { spawn } from 'child_process';
import { createInterface } from 'readline';

// Check if API key is provided
if (!process.env.WISE_API_KEY) {
  console.error('Error: WISE_API_KEY environment variable is not set');
  console.error('Usage: WISE_API_KEY="your-api-key" node test.js');
  process.exit(1);
}

// Start the MCP server with environment variables
const server = spawn('node', ['dist/index.js'], {
  env: process.env,
  stdio: ['pipe', 'pipe', 'inherit']
});

const rl = createInterface({
  input: server.stdout,
  output: process.stdout,
  terminal: false
});

// Handle server output
rl.on('line', (line) => {
  try {
    const message = JSON.parse(line);
    console.log('Server response:', JSON.stringify(message, null, 2));
  } catch (e) {
    // Not JSON, just print it
    console.log('Server output:', line);
  }
});

// Send initialize request
const sendRequest = (request) => {
  console.log('Sending:', JSON.stringify(request, null, 2));
  server.stdin.write(JSON.stringify(request) + '\n');
};

// Test sequence
setTimeout(() => {
  // Initialize
  sendRequest({
    jsonrpc: '2.0',
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0'
      }
    },
    id: 1
  });
}, 100);

setTimeout(() => {
  // List tools
  sendRequest({
    jsonrpc: '2.0',
    method: 'tools/list',
    params: {},
    id: 2
  });
}, 500);

setTimeout(() => {
  // Test currency conversion
  sendRequest({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: {
      name: 'convert_currency',
      arguments: {
        source_currency: 'USD',
        amount: 100,
        target_currency: 'EUR'
      }
    },
    id: 3
  });
}, 1000);

setTimeout(() => {
  // Test list currencies
  sendRequest({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: {
      name: 'list_currencies',
      arguments: {}
    },
    id: 4
  });
}, 2000);

// Exit after tests
setTimeout(() => {
  console.log('\nTests completed');
  process.exit(0);
}, 3000);