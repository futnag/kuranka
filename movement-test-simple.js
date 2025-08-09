// Simple movement test to verify WASD movement works
import { PhysicsManager } from './client/physics-manager.js';
import { Player } from './client/player.js';

console.log('Testing WASD movement...');

// Create physics manager and player
const physicsManager = new PhysicsManager();
const player = new Player('test-player', { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, physicsManager);

console.log('Initial position:', player.getPosition());
console.log('Initial on ground:', physicsManager.isOnGround(player.id));

// Let physics settle for a few frames
for (let i = 0; i < 10; i++) {
    physicsManager.update(0.016);
    player.update(0.016);
}

console.log('After settling - Position:', player.getPosition());
console.log('After settling - On ground:', physicsManager.isOnGround(player.id));

// Test forward movement (W key)
console.log('\nTesting forward movement (W key)...');
player.keys.forward = true;

for (let i = 0; i < 30; i++) {
    physicsManager.update(0.016);
    player.update(0.016);
}

const positionAfterForward = player.getPosition();
console.log('Position after forward movement:', positionAfterForward);
console.log('Movement in Z direction:', positionAfterForward.z - 0);

// Reset
player.keys.forward = false;

// Test right movement (D key)
console.log('\nTesting right movement (D key)...');
player.keys.right = true;

const startX = positionAfterForward.x;
for (let i = 0; i < 30; i++) {
    physicsManager.update(0.016);
    player.update(0.016);
}

const positionAfterRight = player.getPosition();
console.log('Position after right movement:', positionAfterRight);
console.log('Movement in X direction:', positionAfterRight.x - startX);

// Test results
const forwardMovement = Math.abs(positionAfterForward.z);
const rightMovement = Math.abs(positionAfterRight.x - startX);

console.log('\n=== MOVEMENT TEST RESULTS ===');
console.log('Forward movement distance:', forwardMovement.toFixed(3));
console.log('Right movement distance:', rightMovement.toFixed(3));

if (forwardMovement > 0.1 && rightMovement > 0.1) {
    console.log('✅ WASD movement is working correctly!');
} else {
    console.log('❌ WASD movement is not working properly');
    console.log('Expected movement > 0.1 in both directions');
}

// Cleanup
player.dispose();
physicsManager.dispose();

console.log('Movement test completed.');