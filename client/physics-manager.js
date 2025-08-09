// Physics Manager for FPS Game using Cannon.js
import * as CANNON from 'cannon-es';

export class PhysicsManager {
    constructor() {
        this.world = null;
        this.bodies = new Map(); // Map to store physics bodies by ID
        this.meshes = new Map(); // Map to store corresponding Three.js meshes
        this.timeStep = 1/60; // 60 FPS physics simulation
        this.maxSubSteps = 3;
        
        this.init();
    }
    
    init() {
        // Initialize Cannon.js physics world
        this.world = new CANNON.World({
            gravity: new CANNON.Vec3(0, -9.82, 0), // Earth gravity
        });
        
        // Set up collision detection
        this.world.broadphase = new CANNON.NaiveBroadphase();
        this.world.solver.iterations = 10;
        
        // Enable contact material for better collision handling
        this.setupContactMaterials();
        
        // Create ground plane
        this.createGround();
        
        
    }
    
    setupContactMaterials() {
        // Create materials for different surface types
        this.groundMaterial = new CANNON.Material('ground');
        this.playerMaterial = new CANNON.Material('player');
        
        // Define contact material between player and ground
        const playerGroundContact = new CANNON.ContactMaterial(
            this.playerMaterial,
            this.groundMaterial,
            {
                friction: 0.1, // Lower friction for easier movement
                restitution: 0.0, // No bouncing
            }
        );
        
        this.world.addContactMaterial(playerGroundContact);
    }
    
    createGround() {
        // Create ground physics body
        const groundShape = new CANNON.Plane();
        const groundBody = new CANNON.Body({
            mass: 0, // Static body
            material: this.groundMaterial
        });
        
        groundBody.addShape(groundShape);
        groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
        groundBody.position.set(0, 0, 0);
        
        this.world.addBody(groundBody);
        this.bodies.set('ground', groundBody);
        
        
    }
    
    // Add a physics body to the world
    addBody(id, body, mesh = null) {
        this.world.addBody(body);
        this.bodies.set(id, body);
        
        if (mesh) {
            this.meshes.set(id, mesh);
        }
        
        
    }
    
    // Remove a physics body from the world
    removeBody(id) {
        const body = this.bodies.get(id);
        if (body) {
            this.world.removeBody(body);
            this.bodies.delete(id);
            this.meshes.delete(id);
            
        }
    }
    
    // Get a physics body by ID
    getBody(id) {
        return this.bodies.get(id);
    }
    
    // Update physics simulation
    update(deltaTime) {
        // Step the physics world
        this.world.step(this.timeStep, deltaTime, this.maxSubSteps);
        
        // Sync Three.js meshes with physics bodies
        this.syncMeshes();
    }
    
    // Synchronize Three.js meshes with physics bodies
    syncMeshes() {
        for (const [id, mesh] of this.meshes) {
            const body = this.bodies.get(id);
            if (body && mesh) {
                // Copy position from physics body to mesh
                mesh.position.copy(body.position);
                mesh.quaternion.copy(body.quaternion);
            }
        }
    }
    
    // Create a box physics body
    createBoxBody(id, size, position, mass = 1, material = null) {
        const shape = new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2));
        const body = new CANNON.Body({
            mass: mass,
            material: material || this.playerMaterial
        });
        
        body.addShape(shape);
        body.position.set(position.x, position.y, position.z);
        
        this.addBody(id, body);
        return body;
    }
    
    // Create a sphere physics body
    createSphereBody(id, radius, position, mass = 1, material = null) {
        const shape = new CANNON.Sphere(radius);
        const body = new CANNON.Body({
            mass: mass,
            material: material || this.playerMaterial
        });
        
        body.addShape(shape);
        body.position.set(position.x, position.y, position.z);
        
        this.addBody(id, body);
        return body;
    }
    
    // Create a capsule physics body (for player character)
    createCapsuleBody(id, radius, height, position, mass = 1, material = null) {
        // Cannon.js doesn't have a capsule shape, so we'll use a cylinder with spheres
        const cylinderShape = new CANNON.Cylinder(radius, radius, height, 8);
        const body = new CANNON.Body({
            mass: mass,
            material: material || this.playerMaterial
        });
        
        body.addShape(cylinderShape);
        body.position.set(position.x, position.y, position.z);
        
        // Prevent rotation around X and Z axes (keep player upright)
        body.fixedRotation = true;
        body.updateMassProperties();
        
        // Add damping to prevent unwanted movement
        body.linearDamping = 0.1; // Light linear damping
        body.angularDamping = 0.9; // Strong angular damping to prevent spinning
        
        this.addBody(id, body);
        return body;
    }
    
    // Apply force to a body
    applyForce(id, force, worldPoint = null) {
        const body = this.bodies.get(id);
        if (body) {
            if (worldPoint) {
                body.applyForce(new CANNON.Vec3(force.x, force.y, force.z), new CANNON.Vec3(worldPoint.x, worldPoint.y, worldPoint.z));
            } else {
                body.applyForce(new CANNON.Vec3(force.x, force.y, force.z), body.position);
            }
        }
    }
    
    // Apply impulse to a body (for instant velocity changes like jumping)
    applyImpulse(id, impulse, worldPoint = null) {
        const body = this.bodies.get(id);
        if (body) {
            if (worldPoint) {
                body.applyImpulse(new CANNON.Vec3(impulse.x, impulse.y, impulse.z), new CANNON.Vec3(worldPoint.x, worldPoint.y, worldPoint.z));
            } else {
                body.applyImpulse(new CANNON.Vec3(impulse.x, impulse.y, impulse.z), body.position);
            }
        }
    }
    
    // Set velocity of a body
    setVelocity(id, velocity) {
        const body = this.bodies.get(id);
        if (body) {
            body.velocity.set(velocity.x, velocity.y, velocity.z);
        }
    }
    
    // Get velocity of a body
    getVelocity(id) {
        const body = this.bodies.get(id);
        if (body) {
            return {
                x: body.velocity.x,
                y: body.velocity.y,
                z: body.velocity.z
            };
        }
        return { x: 0, y: 0, z: 0 };
    }
    
    // Check if a body is on the ground (for jump detection)
    isOnGround(id, threshold = 0.5) {
        const body = this.bodies.get(id);
        if (!body) return false;
        
        // Check if the body has low vertical velocity and is close to ground
        // Player capsule height is 1.5, radius is 0.3, so ground contact should be around y = 0.75
        const onGround = Math.abs(body.velocity.y) < threshold && body.position.y <= 1.5;
        
        return onGround;
    }
    
    // Raycast from a position in a direction
    raycast(from, to) {
        const result = new CANNON.RaycastResult();
        this.world.raycastClosest(
            new CANNON.Vec3(from.x, from.y, from.z),
            new CANNON.Vec3(to.x, to.y, to.z),
            {},
            result
        );
        
        return {
            hasHit: result.hasHit,
            distance: result.distance,
            point: result.hitPointWorld ? {
                x: result.hitPointWorld.x,
                y: result.hitPointWorld.y,
                z: result.hitPointWorld.z
            } : null,
            normal: result.hitNormalWorld ? {
                x: result.hitNormalWorld.x,
                y: result.hitNormalWorld.y,
                z: result.hitNormalWorld.z
            } : null,
            body: result.body
        };
    }
    
    // Get physics world for advanced operations
    getWorld() {
        return this.world;
    }
    
    // Dispose of physics world
    dispose() {
        // Clear all bodies
        this.bodies.clear();
        this.meshes.clear();
        
        // Clear the world
        if (this.world) {
            this.world.bodies.forEach(body => {
                this.world.removeBody(body);
            });
        }
        
        
    }
}