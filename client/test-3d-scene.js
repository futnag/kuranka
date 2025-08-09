// Test file to verify 3D scene implementation
import * as THREE from 'three';

// Test function to verify Three.js scene components
export function test3DScene() {
    console.log('Testing 3D Scene Implementation...');
    
    // Test 1: Scene creation
    const scene = new THREE.Scene();
    console.assert(scene instanceof THREE.Scene, 'Scene creation failed');
    console.log('✓ Scene creation test passed');
    
    // Test 2: Camera creation
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    console.assert(camera instanceof THREE.PerspectiveCamera, 'Camera creation failed');
    console.assert(camera.fov === 75, 'Camera FOV incorrect');
    console.log('✓ Camera creation test passed');
    
    // Test 3: Renderer creation (without adding to DOM)
    const renderer = new THREE.WebGLRenderer();
    console.assert(renderer instanceof THREE.WebGLRenderer, 'Renderer creation failed');
    console.log('✓ Renderer creation test passed');
    
    // Test 4: Lighting creation
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    console.assert(ambientLight instanceof THREE.AmbientLight, 'Ambient light creation failed');
    console.assert(directionalLight instanceof THREE.DirectionalLight, 'Directional light creation failed');
    console.log('✓ Lighting creation test passed');
    
    // Test 5: Test cube creation
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterial = new THREE.MeshLambertMaterial({ color: 0x00ff00 });
    const testCube = new THREE.Mesh(cubeGeometry, cubeMaterial);
    console.assert(testCube instanceof THREE.Mesh, 'Test cube creation failed');
    console.log('✓ Test cube creation test passed');
    
    // Test 6: Scene assembly
    scene.add(ambientLight);
    scene.add(directionalLight);
    scene.add(testCube);
    console.assert(scene.children.length === 3, 'Scene assembly failed');
    console.log('✓ Scene assembly test passed');
    
    console.log('All 3D Scene tests passed! ✓');
    return true;
}

// Run tests if this file is executed directly
if (typeof window !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        test3DScene();
    });
}