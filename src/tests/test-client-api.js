// Test script to verify telescope-js-client sends JSON stack traces
const fetch = require('node-fetch');

async function testClientAPI() {
    console.log('Testing telescope-js-client API format...');
    
    try {
        // Test the backend API directly to see current format
        const response = await fetch('http://localhost:8080/api/v1/events?project_id=TS-524312&limit=1');
        const data = await response.json();
        
        if (data.events && data.events.length > 0) {
            const event = data.events[0];
            console.log('\n=== Current Backend Data ===');
            console.log('Event ID:', event.id);
            console.log('Message:', event.message);
            console.log('Stack Trace Type:', typeof event.stack_trace);
            
            if (event.stack_trace) {
                if (typeof event.stack_trace === 'object' && event.stack_trace.frames) {
                    console.log('✅ JSON Stack Trace Format Found!');
                    console.log('Frames:', event.stack_trace.frames.length);
                    console.log('First Frame:', JSON.stringify(event.stack_trace.frames[0], null, 2));
                } else if (typeof event.stack_trace === 'string') {
                    console.log('❌ String Stack Trace Format (old):');
                    console.log(event.stack_trace.substring(0, 200) + '...');
                } else {
                    console.log('❓ Unknown format:', event.stack_trace);
                }
            } else {
                console.log('No stack trace found');
            }
        } else {
            console.log('No events found');
        }
    } catch (error) {
        console.error('Error testing API:', error.message);
    }
}

testClientAPI();
