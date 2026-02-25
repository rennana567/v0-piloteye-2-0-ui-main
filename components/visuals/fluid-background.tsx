'use client'

import React, { Suspense, useState, useEffect } from "react"
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'

function ParticleWave({ mousePosition }: { mousePosition: React.MutableRefObject<[number, number]> }) {
  const pointsRef = useRef<THREE.Points>(null)
  const timeRef = useRef(0)

  // Create particle grid
  const { positions, colors } = useMemo(() => {
    const particleCount = 100 // Particles per row/column
    const positions = new Float32Array(particleCount * particleCount * 3)
    const colors = new Float32Array(particleCount * particleCount * 3)

    const spacing = 0.15
    const width = particleCount * spacing

    for (let i = 0; i < particleCount; i++) {
      for (let j = 0; j < particleCount; j++) {
        const index = (i * particleCount + j) * 3

        positions[index] = i * spacing - width / 2
        positions[index + 1] = 0
        positions[index + 2] = j * spacing - width / 2

        // Color variation (Vibrant Piloteye Blue)
        const ratio = (i + j) / (particleCount * 2)
        colors[index] = 0.2 + ratio * 0.1      // R
        colors[index + 1] = 0.4 + ratio * 0.1  // G
        colors[index + 2] = 0.9 - ratio * 0.2  // B
      }
    }

    return { positions, colors }
  }, [])

  // Generate circle texture for round particles
  const circleTexture = useMemo(() => {
    // Safety check for server-side rendering
    if (typeof document === 'undefined') return null

    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 32
    const context = canvas.getContext('2d')
    if (context) {
      context.beginPath()
      context.arc(16, 16, 14, 0, 2 * Math.PI)
      context.fillStyle = 'white'
      context.fill()
    }
    return new THREE.CanvasTexture(canvas)
  }, [])

  useFrame((state) => {
    if (!pointsRef.current) return

    timeRef.current = state.clock.elapsedTime
    const positions = pointsRef.current.geometry.attributes.position.array as Float32Array
    const particleCount = 100
    const spacing = 0.15
    const width = particleCount * spacing

    for (let i = 0; i < particleCount; i++) {
      for (let j = 0; j < particleCount; j++) {
        const index = (i * particleCount + j) * 3

        const x = i * spacing - width / 2
        const z = j * spacing - width / 2

        // Create multiple wave layers
        const wave1 = Math.sin(x * 0.5 + timeRef.current * 0.5) * Math.cos(z * 0.5 + timeRef.current * 0.3)
        const wave2 = Math.sin(x * 0.8 - timeRef.current * 0.4) * Math.cos(z * 0.3 + timeRef.current * 0.6)
        const wave3 = Math.sin((x + z) * 0.3 + timeRef.current * 0.25)

        // Mouse interaction
        const mouseX = mousePosition.current[0] * 5
        const mouseY = mousePosition.current[1] * 5
        const distToMouse = Math.sqrt(Math.pow(x - mouseX, 2) + Math.pow(z - mouseY, 2))
        const mouseInfluence = Math.max(0, 1 - distToMouse / 3) * Math.sin(timeRef.current * 2)

        // Combine waves
        const y = (wave1 * 0.8 + wave2 * 0.5 + wave3 * 0.3) * 1.2 + mouseInfluence * 0.8

        positions[index + 1] = y
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true
    pointsRef.current.rotation.x = -Math.PI / 3.5
    pointsRef.current.position.y = -2
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={circleTexture}
        size={0.06}
        vertexColors
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

function Scene({ mousePosition }: { mousePosition: React.MutableRefObject<[number, number]> }) {
  return (
    <>
      <ambientLight intensity={0.8} />
      <ParticleWave mousePosition={mousePosition} />
    </>
  )
}

function FallbackBackground() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      {/* Base gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50/50 to-violet-50/30" />

      {/* Animated blobs */}
      <div className="absolute -left-20 -top-20 h-96 w-96 animate-pulse rounded-full bg-blue-200/40 blur-3xl" />
      <div className="absolute -right-20 top-1/3 h-80 w-80 animate-pulse rounded-full bg-indigo-200/35 blur-3xl" style={{ animationDelay: '1s' }} />
      <div className="absolute bottom-0 left-1/3 h-72 w-72 animate-pulse rounded-full bg-violet-200/30 blur-3xl" style={{ animationDelay: '2s' }} />

      {/* Dot pattern */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(99 102 241 / 0.2) 1px, transparent 0)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Bottom fade */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </div>
  )
}

export function FluidBackground() {
  const mousePosition = useRef<[number, number]>([0, 0])
  const [isClient, setIsClient] = useState(false)
  const [hasWebGL, setHasWebGL] = useState(true)

  useEffect(() => {
    setIsClient(true)
    // Check WebGL support
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      if (!gl) {
        setHasWebGL(false)
        console.log('[v0] WebGL not supported, using fallback')
      } else {
        console.log('[v0] WebGL supported, initializing 3D background')
      }
    } catch (e) {
      setHasWebGL(false)
      console.log('[v0] WebGL check failed:', e)
    }
  }, [])

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY, currentTarget } = event
    const { width, height } = currentTarget.getBoundingClientRect()

    const x = (clientX / width) * 2 - 1
    const y = -(clientY / height) * 2 + 1

    mousePosition.current = [x, y]
  }

  // Show fallback during SSR or if WebGL is not supported
  if (!isClient || !hasWebGL) {
    return <FallbackBackground />
  }

  return (
    <div
      className="absolute inset-0"
      onMouseMove={handleMouseMove}
    >
      <Suspense fallback={<FallbackBackground />}>
        {/* Debug indicator - remove after confirming visibility */}
        {/* <div className="absolute top-0 left-0 p-2 bg-red-500 text-white text-xs z-50">3D Active</div> */}

        <Canvas
          camera={{ position: [0, 3, 6], fov: 55 }}
          dpr={[1, 2]}
          performance={{ min: 0.5 }}
          gl={{ antialias: true, alpha: true }}
          onCreated={() => console.log('[v0] Canvas created successfully')}
        >
          {/* Transparent background - visual color comes from CSS bg-background */}
          <Scene mousePosition={mousePosition} />
        </Canvas>
      </Suspense>
    </div>
  )
}
