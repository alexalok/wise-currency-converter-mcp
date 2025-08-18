#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { WiseClient } from './wise-client.js';
import { SUPPORTED_CURRENCIES } from './types.js';

// API key can be passed via environment variable WISE_API_KEY
const wiseClient = new WiseClient();

const convertCurrencyTool: Tool = {
  name: 'convert_currency',
  description: 'Convert an amount from one currency to another using Wise exchange rates',
  inputSchema: {
    type: 'object',
    properties: {
      source_currency: {
        type: 'string',
        description: 'Source currency code (e.g., USD, EUR, GBP)',
        enum: SUPPORTED_CURRENCIES
      },
      amount: {
        type: 'number',
        description: 'Amount to convert',
        minimum: 0
      },
      target_currency: {
        type: 'string',
        description: 'Target currency code (e.g., USD, EUR, GBP)',
        enum: SUPPORTED_CURRENCIES
      },
      date: {
        type: 'string',
        description: 'Date for historical rate (YYYY-MM-DD format). If not provided, uses current rate',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$'
      }
    },
    required: ['source_currency', 'amount', 'target_currency']
  }
};

const listCurrenciesTool: Tool = {
  name: 'list_currencies',
  description: 'Get a list of all supported currency codes',
  inputSchema: {
    type: 'object',
    properties: {}
  }
};

const server = new Server(
  {
    name: 'wise-currency-converter',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [convertCurrencyTool, listCurrenciesTool],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'convert_currency') {
      const { source_currency, amount, target_currency, date } = args as any;
      
      if (!source_currency || !target_currency || amount === undefined) {
        throw new Error('Missing required parameters');
      }
      
      const result = await wiseClient.convertCurrency(
        source_currency.toUpperCase(),
        amount,
        target_currency.toUpperCase(),
        date
      );
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              source_currency: source_currency.toUpperCase(),
              source_amount: amount,
              target_currency: target_currency.toUpperCase(),
              target_amount: result.convertedAmount,
              exchange_rate: result.exchangeRate,
              date: date || new Date().toISOString().split('T')[0]
            }, null, 2)
          }
        ]
      };
    }
    
    if (name === 'list_currencies') {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              currencies: SUPPORTED_CURRENCIES,
              total: SUPPORTED_CURRENCIES.length
            }, null, 2)
          }
        ]
      };
    }
    
    throw new Error(`Unknown tool: ${name}`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`
        }
      ],
      isError: true
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Wise Currency Converter MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});