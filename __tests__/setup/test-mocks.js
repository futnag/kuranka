/**
 * Comprehensive Test Mocks for Integration Testing
 * Provides mocks for Three.js, Cannon.js, Socket.io, and browser APIs
 */

// Three.js Mocks
global.THREE = {
  Vector3: class MockVector3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
    
    set(x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    
    copy(v) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    }
    
    add(v) {
      this.x += v.x;
      this.y += v.y;
      this.z += v.z;
      return this;
    }
    
    multiplyScalar(scalar) {
      this.x *= scalar;
      this.y *= scalar;
      this.z *= scalar;
      return this;
    }
    
    normalize() {
      const length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
      if (length > 0) {
        this.x /= length;
        this.y /= length;
        this.z /= length;
      }
      return this;
    }
    
    length() {
      return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }
    
    distanceTo(v) {
      const dx = this.x - v.x;
      const dy = this.y - v.y;
      const dz = this.z - v.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    
    clone() {
      return new THREE.Vector3(this.x, this.y, this.z);
    }
  },
  
  Euler: class MockEuler {
    constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
      this.x = x;
      this.y = y;
      this.z = z;
      this.order = order;
    }
    
    set(x, y, z, order) {
      this.x = x;
      this.y = y;
      this.z = z;
      if (order !== undefined) this.order = order;
      return this;
    }
    
    copy(euler) {
      this.x = euler.x;
      this.y = euler.y;
      this.z = euler.z;
      this.order = euler.order;
      return this;
    }
    
    clone() {
      return new THREE.Euler(this.x, this.y, this.z, this.order);
    }
  },
  
  Scene: class MockScene {
    constructor() {
      this.children = [];
    }
    
    add(object) {
      this.children.push(object);
    }
    
    remove(object) {
      const index = this.children.indexOf(object);
      if (index !== -1) {
        this.children.splice(index, 1);
      }
    }
  },
  
  PerspectiveCamera: class MockPerspectiveCamera {
    constructor(fov, aspect, near, far) {
      this.fov = fov;
      this.aspect = aspect;
      this.near = near;
      this.far = far;
      this.position = new THREE.Vector3();
      this.rotation = new THREE.Euler();
    }
    
    updateProjectionMatrix() {}
  },
  
  WebGLRenderer: class MockWebGLRenderer {
    constructor(options = {}) {
      this.domElement = {
        style: {},
        addEventListener: jest.fn(),
        removeEventListener: jest.fn()
      };
      this.shadowMap = {
        enabled: false,
        type: null
      };
    }
    
    setSize(width, height) {}
    setClearColor(color) {}
    render(scene, camera) {}
    dispose() {}
  },
  
  Mesh: class MockMesh {
    constructor(geometry, material) {
      this.geometry = geometry;
      this.material = material;
      this.position = new THREE.Vector3();
      this.rotation = new THREE.Euler();
      this.scale = new THREE.Vector3(1, 1, 1);
      this.visible = true;
    }
    
    dispose() {
      if (this.geometry && this.geometry.dispose) this.geometry.dispose();
      if (this.material && this.material.dispose) this.material.dispose();
    }
  },
  
  BoxGeometry: class MockBoxGeometry {
    constructor(width, height, depth) {
      this.width = width;
      this.height = height;
      this.depth = depth;
    }
    
    dispose() {}
  },
  
  SphereGeometry: class MockSphereGeometry {
    constructor(radius, widthSegments, heightSegments) {
      this.radius = radius;
      this.widthSegments = widthSegments;
      this.heightSegments = heightSegments;
    }
    
    dispose() {}
  },
  
  MeshBasicMaterial: class MockMeshBasicMaterial {
    constructor(parameters = {}) {
      this.color = parameters.color || 0xffffff;
      this.transparent = parameters.transparent || false;
      this.opacity = parameters.opacity || 1;
    }
    
    dispose() {}
  },
  
  Raycaster: class MockRaycaster {
    constructor() {
      this.ray = {
        origin: new THREE.Vector3(),
        direction: new THREE.Vector3()
      };
    }
    
    set(origin, direction) {
      this.ray.origin.copy(origin);
      this.ray.direction.copy(direction);
    }
    
    intersectObjects(objects, recursive = false) {
      // Mock intersection results
      return objects.map((obj, index) => ({
        distance: index + 1,
        point: new THREE.Vector3(index, 0, 0),
        object: obj,
        face: null,
        faceIndex: 0
      }));
    }
  },
  
  Clock: class MockClock {
    constructor() {
      this.startTime = Date.now();
      this.oldTime = this.startTime;
    }
    
    getDelta() {
      return 0.016; // 60fps
    }
    
    getElapsedTime() {
      return (Date.now() - this.startTime) / 1000;
    }
  }
};

// Cannon.js Mocks
global.CANNON = {
  Vec3: class MockVec3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
    
    set(x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    
    copy(v) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    }
    
    clone() {
      return new CANNON.Vec3(this.x, this.y, this.z);
    }
  },
  
  World: class MockWorld {
    constructor(options = {}) {
      this.gravity = options.gravity || new CANNON.Vec3(0, -9.82, 0);
      this.bodies = [];
      this.contactMaterials = [];
      this.broadphase = null;
      this.solver = null;
    }
    
    addBody(body) {
      this.bodies.push(body);
    }
    
    removeBody(body) {
      const index = this.bodies.indexOf(body);
      if (index !== -1) {
        this.bodies.splice(index, 1);
      }
    }
    
    step(timeStep, timeSinceLastCalled, maxSubSteps) {
      // Mock physics step
    }
    
    addContactMaterial(contactMaterial) {
      this.contactMaterials.push(contactMaterial);
    }
  },
  
  Body: class MockBody {
    constructor(options = {}) {
      this.mass = options.mass || 0;
      this.position = new CANNON.Vec3();
      this.velocity = new CANNON.Vec3();
      this.angularVelocity = new CANNON.Vec3();
      this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
      this.shapes = [];
      this.material = options.material || null;
      this.type = options.type || CANNON.Body.DYNAMIC;
    }
    
    addShape(shape, offset, orientation) {
      this.shapes.push(shape);
    }
    
    applyForce(force, worldPoint) {
      // Mock force application
    }
    
    applyImpulse(impulse, worldPoint) {
      // Mock impulse application
    }
  },
  
  Box: class MockBox {
    constructor(halfExtents) {
      this.halfExtents = halfExtents;
      this.type = 'Box';
    }
  },
  
  Sphere: class MockSphere {
    constructor(radius) {
      this.radius = radius;
      this.type = 'Sphere';
    }
  },
  
  Plane: class MockPlane {
    constructor() {
      this.type = 'Plane';
    }
  },
  
  Material: class MockMaterial {
    constructor(options = {}) {
      this.friction = options.friction || 0.4;
      this.restitution = options.restitution || 0.3;
    }
  },
  
  ContactMaterial: class MockContactMaterial {
    constructor(materialA, materialB, options = {}) {
      this.materialA = materialA;
      this.materialB = materialB;
      this.friction = options.friction || 0.4;
      this.restitution = options.restitution || 0.3;
    }
  },
  
  Ray: class MockRay {
    constructor(from, to) {
      this.from = from || new CANNON.Vec3();
      this.to = to || new CANNON.Vec3();
    }
    
    intersectWorld(world, options) {
      return {
        hasHit: false,
        body: null,
        point: new CANNON.Vec3(),
        distance: Infinity
      };
    }
  }
};

// Add Body types
CANNON.Body.DYNAMIC = 1;
CANNON.Body.STATIC = 2;
CANNON.Body.KINEMATIC = 4;

// Socket.io Mock
global.io = jest.fn(() => ({
  on: jest.fn(),
  emit: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
  connected: true,
  id: 'mock-socket-id'
}));

// Browser API Mocks
global.document = {
  createElement: jest.fn((tagName) => {
    const element = {
      tagName: tagName.toUpperCase(),
      style: {},
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      appendChild: jest.fn(),
      removeChild: jest.fn(),
      getAttribute: jest.fn(),
      setAttribute: jest.fn(),
      innerHTML: '',
      textContent: '',
      classList: {
        add: jest.fn(),
        remove: jest.fn(),
        contains: jest.fn(() => false)
      }
    };
    
    if (tagName === 'canvas') {
      element.getContext = jest.fn(() => ({
        fillRect: jest.fn(),
        clearRect: jest.fn(),
        drawImage: jest.fn(),
        fillText: jest.fn(),
        strokeText: jest.fn(),
        measureText: jest.fn(() => ({ width: 100 })),
        save: jest.fn(),
        restore: jest.fn(),
        translate: jest.fn(),
        rotate: jest.fn(),
        scale: jest.fn(),
        beginPath: jest.fn(),
        closePath: jest.fn(),
        moveTo: jest.fn(),
        lineTo: jest.fn(),
        arc: jest.fn(),
        fill: jest.fn(),
        stroke: jest.fn()
      }));
      element.width = 800;
      element.height = 600;
    }
    
    return element;
  }),
  
  getElementById: jest.fn(() => ({
    style: {},
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    appendChild: jest.fn(),
    removeChild: jest.fn()
  })),
  
  querySelector: jest.fn(() => null),
  querySelectorAll: jest.fn(() => []),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  
  body: {
    appendChild: jest.fn(),
    removeChild: jest.fn(),
    style: {}
  }
};

global.window = {
  innerWidth: 1024,
  innerHeight: 768,
  devicePixelRatio: 1,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  requestAnimationFrame: jest.fn((callback) => {
    setTimeout(callback, 16);
    return 1;
  }),
  cancelAnimationFrame: jest.fn(),
  location: {
    origin: 'http://localhost:3000',
    href: 'http://localhost:3000',
    protocol: 'http:',
    host: 'localhost:3000',
    hostname: 'localhost',
    port: '3000',
    pathname: '/',
    search: '',
    hash: ''
  },
  performance: {
    now: jest.fn(() => Date.now())
  }
};

// WebGL Context Mock
global.WebGLRenderingContext = {
  DEPTH_TEST: 0x0B71,
  LEQUAL: 0x0203,
  COLOR_BUFFER_BIT: 0x00004000,
  DEPTH_BUFFER_BIT: 0x00000100
};

// Audio Context Mock
global.AudioContext = class MockAudioContext {
  constructor() {
    this.state = 'running';
    this.sampleRate = 44100;
  }
  
  createOscillator() {
    return {
      connect: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      frequency: { value: 440 }
    };
  }
  
  createGain() {
    return {
      connect: jest.fn(),
      gain: { value: 1 }
    };
  }
  
  get destination() {
    return { connect: jest.fn() };
  }
};

// Pointer Lock API Mock
global.document.exitPointerLock = jest.fn();
global.Element.prototype.requestPointerLock = jest.fn();

// Fullscreen API Mock
global.document.exitFullscreen = jest.fn();
global.Element.prototype.requestFullscreen = jest.fn();

// Console methods for testing
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  debug: jest.fn()
};

// Export for use in tests
module.exports = {
  THREE: global.THREE,
  CANNON: global.CANNON,
  io: global.io,
  document: global.document,
  window: global.window
};