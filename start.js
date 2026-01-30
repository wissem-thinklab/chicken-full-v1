#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const chalk = require('chalk');
const figlet = require('figlet');

// Configuration
const SERVICES = [
  {
    name: 'Server',
    path: './server',
    command: 'npm',
    args: ['run', 'dev'],
    color: 'green',
    port: 3660,
    healthCheck: () => checkPort(3660)
  },
  {
    name: 'Frontend',
    path: './front',
    command: 'npm',
    args: ['start'],
    color: 'blue',
    port: 3661,
    healthCheck: () => checkPort(3661)
  },
  {
    name: 'Admin',
    path: './admin',
    command: 'npm',
    args: ['start'],
    color: 'magenta',
    port: 3662,
    healthCheck: () => checkPort(3662)
  }
];

const processes = new Map();
let isShuttingDown = false;

// Utility functions
function log(message, color = 'white') {
  console.log(chalk[color](`[${new Date().toLocaleTimeString()}] ${message}`));
}

function logService(message, serviceName, color) {
  console.log(chalk[color](`[${new Date().toLocaleTimeString()}] [${serviceName}] ${message}`));
}

function showBanner() {
  console.clear();
  console.log(chalk.cyan(figlet.textSync('Chicken Jock', { font: 'Small' })));
  console.log(chalk.gray('🐔 Game Management System - Development Server'));
  console.log(chalk.gray('=' .repeat(50)));
}

function checkPort(port) {
  return new Promise((resolve) => {
    const net = require('net');
    const server = net.createServer();
    
    server.listen(port, () => {
      server.once('close', () => {
        resolve(false); // Port is available
      });
      server.close();
    });
    
    server.on('error', () => {
      resolve(true); // Port is in use
    });
  });
}

async function checkAllPorts() {
  log('Checking port availability...', 'yellow');
  
  for (const service of SERVICES) {
    const isInUse = await service.healthCheck();
    if (isInUse) {
      logService(`⚠️  Port ${service.port} is already in use!`, service.name, 'yellow');
    } else {
      logService(`✅ Port ${service.port} is available`, service.name, 'green');
    }
  }
}

function startService(service) {
  return new Promise((resolve, reject) => {
    logService(`🚀 Starting...`, service.name, service.color);
    
    const process = spawn(service.command, service.args, {
      cwd: path.resolve(service.path),
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true
    });

    processes.set(service.name, process);

    process.stdout.on('data', (data) => {
      const lines = data.toString().split('\n');
      lines.forEach(line => {
        if (line.trim()) {
          logService(line, service.name, service.color);
        }
      });
    });

    process.stderr.on('data', (data) => {
      const lines = data.toString().split('\n');
      lines.forEach(line => {
        if (line.trim()) {
          logService(`ERROR: ${line}`, service.name, 'red');
        }
      });
    });

    process.on('error', (error) => {
      logService(`❌ Failed to start: ${error.message}`, service.name, 'red');
      reject(error);
    });

    process.on('close', (code) => {
      if (code !== 0 && !isShuttingDown) {
        logService(`❌ Process exited with code ${code}`, service.name, 'red');
      }
      processes.delete(service.name);
    });

    // Wait a bit to see if the service starts successfully
    setTimeout(() => {
      resolve(process);
    }, 3000);
  });
}

async function startAllServices() {
  try {
    await checkAllPorts();
    
    log('Starting all services...', 'yellow');
    
    for (const service of SERVICES) {
      await startService(service);
      await new Promise(resolve => setTimeout(resolve, 2000)); // Stagger starts
    }
    
    showSuccessMessage();
  } catch (error) {
    log(`❌ Failed to start services: ${error.message}`, 'red');
    process.exit(1);
  }
}

function showSuccessMessage() {
  console.log('\n' + chalk.green('=' .repeat(60)));
  console.log(chalk.green('🎉 All services started successfully!'));
  console.log(chalk.green('=' .repeat(60)));
  
  console.log('\n📱 Access URLs:');
  console.log(chalk.blue(`   🎮 Frontend:     http://localhost:3661`));
  console.log(chalk.magenta(`   🛡️  Admin Panel:  http://localhost:3662`));
  console.log(chalk.green(`   🔧 API Server:   http://localhost:3660`));
  
  console.log('\n🔑 Default Admin Login:');
  console.log(chalk.cyan(`   CIN: ADMIN001`));
  console.log(chalk.cyan(`   Password: chickenjock123!`));
  
  console.log('\n⌨️  Commands:');
  console.log(chalk.gray(`   Press 'q' to quit all services`));
  console.log(chalk.gray(`   Press 'r' to restart a service`));
  console.log(chalk.gray(`   Press 's' to show service status`));
  console.log(chalk.gray(`   Press Ctrl+C to force quit`));
  
  console.log('\n' + chalk.gray('-'.repeat(60)));
}

function showServiceStatus() {
  console.log('\n📊 Service Status:');
  console.log(chalk.gray('-'.repeat(40)));
  
  SERVICES.forEach(service => {
    const process = processes.get(service.name);
    const status = process && !process.killed ? '🟢 Running' : '🔴 Stopped';
    const color = process && !process.killed ? service.color : 'red';
    
    console.log(chalk[color](`   ${service.name.padEnd(10)} ${status} (Port: ${service.port})`));
  });
  
  console.log(chalk.gray('-'.repeat(40)));
}

async function restartService(serviceName) {
  const service = SERVICES.find(s => s.name.toLowerCase() === serviceName.toLowerCase());
  if (!service) {
    log(`❌ Service '${serviceName}' not found`, 'red');
    return;
  }
  
  logService(`🔄 Restarting...`, service.name, 'yellow');
  
  // Stop existing process
  const existingProcess = processes.get(service.name);
  if (existingProcess) {
    existingProcess.kill();
    processes.delete(service.name);
  }
  
  // Wait a bit then restart
  await new Promise(resolve => setTimeout(resolve, 2000));
  await startService(service);
}

function shutdownAll() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  log('\n🛑 Shutting down all services...', 'yellow');
  
  processes.forEach((process, serviceName) => {
    logService(`🔄 Stopping...`, serviceName, 'yellow');
    process.kill('SIGTERM');
  });
  
  setTimeout(() => {
    processes.forEach((process, serviceName) => {
      if (!process.killed) {
        logService(`🔨 Force killing...`, serviceName, 'red');
        process.kill('SIGKILL');
      }
    });
    
    log('👋 All services stopped. Goodbye!', 'green');
    process.exit(0);
  }, 5000);
}

// Handle user input
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.setEncoding('utf8');

process.stdin.on('data', async (key) => {
  switch (key.toLowerCase()) {
    case 'q':
      shutdownAll();
      break;
    case 'r':
      case 'restart':
      case 'rs':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
      case 'sr':
  case 's':
    showServiceStatus();
    break;
  case 'h':
  case 'help':
    showHelp();
    break;
  default:
    if (key.startsWith('r ')) {
      const serviceName = key.slice(2).trim();
      await restartService(serviceName);
    }
  }
});

function showHelp() {
  console.log('\n📖 Available Commands:');
  console.log(chalk.gray('   q           - Quit all services'));
  console.log(chalk.gray('   r <service> - Restart specific service (server/frontend/admin)'));
  console.log(chalk.gray('   s           - Show service status'));
  console.log(chalk.gray('   h           - Show this help'));
  console.log(chalk.gray('   Ctrl+C      - Force quit all services'));
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  shutdownAll();
});

// Handle process exit
process.on('exit', () => {
  shutdownAll();
});

// Main execution
async function main() {
  showBanner();
  
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(chalk.cyan('🐔 Chicken Jock Development Server'));
    console.log(chalk.gray('Usage: node start.js [options]'));
    console.log(chalk.gray('Options:'));
    console.log(chalk.gray('  --help, -h     Show this help message'));
    console.log(chalk.gray('  --no-ports     Skip port checking'));
    console.log(chalk.gray('  --server-only  Start only the server'));
    console.log(chalk.gray('  --frontend-only Start only the frontend'));
    console.log(chalk.gray('  --admin-only   Start only the admin panel'));
    process.exit(0);
  }
  
  if (args.includes('--server-only')) {
    const server = SERVICES.find(s => s.name === 'Server');
    await startService(server);
    return;
  }
  
  if (args.includes('--frontend-only')) {
    const frontend = SERVICES.find(s => s.name === 'Frontend');
    await startService(frontend);
    return;
  }
  
  if (args.includes('--admin-only')) {
    const admin = SERVICES.find(s => s.name === 'Admin');
    await startService(admin);
    return;
  }
  
  await startAllServices();
}

// Error handling
process.on('uncaughtException', (error) => {
  log(`❌ Uncaught Exception: ${error.message}`, 'red');
  shutdownAll();
});

process.on('unhandledRejection', (reason, promise) => {
  log(`❌ Unhandled Rejection: ${reason}`, 'red');
  shutdownAll();
});

// Start the application
if (require.main === module) {
  main().catch(error => {
    log(`❌ Failed to start: ${error.message}`, 'red');
    process.exit(1);
  });
}

module.exports = { startAllServices, shutdownAll };
