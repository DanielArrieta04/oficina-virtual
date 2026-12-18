"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Aperture, ArrowUpRight, Command, Crosshair, PencilRuler, ShieldCheck } from "lucide-react";
import type { Group } from "three";
import { roster, type Agent } from "@/lib/roster";
import "./office-scene.css";

type AgentStatus = { busy: boolean; count: number; task: string | null };
type SceneProps = { agents: Record<Agent, AgentStatus>; openAgent: (agent: Agent) => void };
type Vector = [number, number, number];

const stations = {
  shepard: { at: [-2.75, 0, -2.05], angle: -.35, skin: "#be8d72", uniform: "#363c43", trousers: "#242b33", hair: "#352721", desk: "#555e63", icon: Command },
  arthur: { at: [2.45, 0, -2.05], angle: .33, skin: "#bd8967", uniform: "#77604b", trousers: "#4c4136", hair: "#513728", desk: "#746251", icon: Crosshair },
  lara: { at: [-2.75, 0, 1.65], angle: -.31, skin: "#bb8c70", uniform: "#427f74", trousers: "#524639", hair: "#55352b", desk: "#566766", icon: PencilRuler },
  kratos: { at: [2.45, 0, 1.65], angle: .34, skin: "#c1b9ae", uniform: "#77746f", trousers: "#5b4a40", hair: "#3c2b29", desk: "#655d58", icon: ShieldCheck },
} satisfies Record<Agent, { at: Vector; angle: number; skin: string; uniform: string; trousers: string; hair: string; desk: string; icon: typeof Command }>;

const ids = Object.keys(stations) as Agent[];
const jade = "#10B981";

function Block({ at, size, color, angle = 0, glow = false, shadows = true }: {
  at: Vector; size: Vector; color: string; angle?: number; glow?: boolean; shadows?: boolean;
}) {
  return <mesh position={at} rotation={[0, angle, 0]} castShadow={shadows} receiveShadow={shadows}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={.78} emissive={glow ? color : "#000000"} emissiveIntensity={glow ? .85 : 0} />
  </mesh>;
}

function Monitor({ x, busy, angle = 0 }: { x: number; busy: boolean; angle?: number }) {
  return <group position={[x, .9, .79]} rotation={[0, angle, 0]}>
    <Block at={[0, .04, 0]} size={[.37, .07, .23]} color="#292e31" />
    <Block at={[0, .31, 0]} size={[.11, .45, .12]} color="#292e31" />
    <Block at={[0, .53, 0]} size={[.91, .53, .115]} color="#202625" />
    <Block at={[0, .53, -.065]} size={[.81, .43, .018]} color={busy ? "#136d52" : "#334842"} glow />
    <Block at={[0, .59, -.08]} size={[.6, .03, .012]} color={busy ? "#77e5ba" : "#65867b"} shadows={false} />
    <Block at={[-.13, .48, -.08]} size={[.35, .025, .012]} color={busy ? "#60bf9d" : "#526f69"} shadows={false} />
    <Block at={[0, .71, .062]} size={[.46, .038, .014]} color={busy ? jade : "#637b72"} glow={busy} shadows={false} />
  </group>;
}

function Desk({ id, busy }: { id: Agent; busy: boolean }) {
  return <group>
    <Block at={[0, .85, .55]} size={[2.38, .14, 1.13]} color={stations[id].desk} />
    <Block at={[-.99, .4, .56]} size={[.12, .8, .88]} color="#2d3334" />
    <Block at={[.99, .4, .56]} size={[.12, .8, .88]} color="#2d3334" />
    <Block at={[-.27, .94, .31]} size={[.58, .045, .23]} color="#252a2d" />
    {[-.13, -.06, .01].map((z) => <Block key={z} at={[-.27, .967, z + .39]} size={[.47, .012, .023]} color="#788180" shadows={false} />)}
    <Monitor x={id === "lara" ? -.48 : -.59} busy={busy} angle={-.15} />
    {id === "lara" ? <Monitor x={.48} busy={busy} angle={.19} />
      : id === "arthur" ? <group position={[.51, .937, .46]} rotation={[0, -.17, 0]}>
        <Block at={[0, 0, 0]} size={[.65, .026, .53]} color="#d7bd92" />
        <Block at={[-.11, .015, .01]} size={[.025, .009, .45]} color="#55776a" shadows={false} />
        {[-.14, .04, .16].map((z) => <Block key={z} at={[.015, .016, z]} size={[.51, .009, .015]} color="#8c7c60" shadows={false} />)}
        <Block at={[.09, .04, -.07]} size={[.05, .04, .05]} color="#a74d3c" shadows={false} />
      </group> : <group>
        <Block at={[.56, .955, .47]} size={[.48, .058, .53]} angle={-.14} color={id === "kratos" ? "#6b514b" : "#a9a6a0"} />
        <Block at={[.54, .99, .39]} size={[.3, .018, .025]} color="#ded6c4" shadows={false} />
      </group>}
  </group>;
}

function Avatar({ id, active, reduce }: { id: Agent; active: boolean; reduce: boolean }) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const { skin, uniform, trousers, hair } = stations[id];

  useFrame(({ clock }) => {
    const wave = active && !reduce ? Math.sin(clock.elapsedTime * 10) * .13 : 0;
    if (left.current) left.current.rotation.x = wave;
    if (right.current) right.current.rotation.x = -wave;
  });

  return <group position={[0, 0, -.33]}>
    <Block at={[0, .11, -.2]} size={[.53, .08, .45]} color="#2d3235" />
    <Block at={[0, .37, -.2]} size={[.14, .5, .14]} color="#3d4447" />
    <Block at={[0, .58, -.19]} size={[.55, .15, .45]} color="#394144" />
    <Block at={[0, .83, -.38]} size={[.52, .46, .11]} color="#42494b" />
    {[-.13, .13].map((x) => <group key={x}>
      <Block at={[x, .58, .13]} size={[.22, .19, .46]} color={trousers} />
      <Block at={[x, .34, .31]} size={[.19, .41, .19]} color={trousers} />
      <Block at={[x, .105, .37]} size={[.22, .15, .31]} color="#272728" />
    </group>)}
    <Block at={[0, .9, 0]} size={[.49, .52, .3]} color={uniform} />
    <Block at={[0, .674, .013]} size={[.5, .092, .32]} color={trousers} />
    <Block at={[0, 1.2, 0]} size={[.16, .17, .17]} color={skin} />
    <Block at={[0, 1.43, 0]} size={[.385, .395, .33]} color={skin} />
    <Block at={[0, 1.42, .171]} size={[.084, .1, .057]} color={skin} shadows={false} />
    {[-.094, .094].map((x) => <Block key={x} at={[x, 1.48, .17]} size={[.045, .034, .02]} color="#292a2c" shadows={false} />)}
    {id !== "kratos" && <Block at={[0, 1.6, -.018]} size={[.4, .13, .35]} color={hair} />}
    <group ref={left} position={[-.31, 1.02, .02]}>
      <Block at={[0, -.105, .01]} size={[.15, .29, .16]} color={uniform} />
      <Block at={[0, -.17, .22]} size={[.145, .13, .32]} color={id === "lara" || id === "kratos" ? skin : uniform} />
      <Block at={[0, -.17, .39]} size={[.14, .12, .15]} color={skin} />
      {id === "shepard" && <>
        <Block at={[0, -.067, .092]} size={[.142, .11, .025]} color="#a7423c" shadows={false} />
        <Block at={[0, -.125, .096]} size={[.143, .03, .025]} color="#e3ded4" shadows={false} />
      </>}
    </group>
    <group ref={right} position={[.31, 1.02, .02]}>
      <Block at={[0, -.105, .01]} size={[.15, .29, .16]} color={id === "kratos" ? skin : uniform} />
      <Block at={[0, -.17, .22]} size={[.145, .13, .32]} color={id === "lara" || id === "kratos" ? skin : uniform} />
      <Block at={[0, -.17, .39]} size={[.14, .12, .15]} color={skin} />
    </group>
    {id === "shepard" && <Block at={[0, .984, .16]} size={[.37, .22, .06]} color="#555e67" />}
    {id === "arthur" && <>
      <mesh position={[0, 1.66, 0]} castShadow><cylinderGeometry args={[.36, .38, .065, 12]} /><meshStandardMaterial color="#664532" /></mesh>
      <mesh position={[0, 1.77, 0]} castShadow><cylinderGeometry args={[.19, .235, .19, 9]} /><meshStandardMaterial color="#75543b" /></mesh>
      <Block at={[0, 1.275, .156]} size={[.3, .09, .075]} color={hair} />
    </>}
    {id === "lara" && <>
      <Block at={[0, 1.45, -.188]} size={[.39, .29, .105]} color={hair} />
      {[0, 1, 2, 3].map((index) => <Block key={index} at={[.035 + index * .025, 1.32 - index * .115, -.24]} size={[.132 - index * .014, .14, .135]} angle={index % 2 ? .58 : 0} color={hair} />)}
      <Block at={[.11, .938, -.24]} size={[.072, .035, .105]} color="#be9b7b" shadows={false} />
    </>}
    {id === "kratos" && <>
      <Block at={[-.1, 1.528, .171]} size={[.083, .153, .019]} color="#a94237" shadows={false} />
      <Block at={[0, 1.285, .165]} size={[.34, .16, .14]} color={hair} />
      <Block at={[0, 1.223, .177]} size={[.2, .11, .15]} color={hair} />
      <mesh position={[-.12, 1.004, .168]} rotation={[0, 0, .26]}><boxGeometry args={[.12, .28, .035]} /><meshStandardMaterial color="#a94237" /></mesh>
    </>}
  </group>;
}

function Station({ id, status, openAgent, reduce }: { id: Agent; status: AgentStatus; openAgent: SceneProps["openAgent"]; reduce: boolean }) {
  const station = stations[id];
  const [hovered, setHovered] = useState(false);

  function select(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (event.delta < 5) openAgent(id);
  }

  return <group position={station.at} rotation={[0, station.angle, 0]} onClick={select}
    onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
    onPointerOut={() => setHovered(false)}>
    <Block at={[0, .007, .09]} size={[3.12, .025, 2.73]} color={hovered ? "#303a36" : "#232927"} shadows={false} />
    <Block at={[0, .03, 1.43]} size={[2.42, .021, .035]} color={status.busy ? jade : "#53615c"} glow={status.busy} shadows={false} />
    <Desk id={id} busy={status.busy} />
    <Avatar id={id} active={status.busy} reduce={reduce} />
    {status.busy && <Html center position={[0, 2.2, -.44]} zIndexRange={[8, 1]} style={{ pointerEvents: "none" }}>
      <span className="office-scene-label"><span />{status.task || roster[id].active}</span>
    </Html>}
  </group>;
}

function Room() {
  return <group>
    <Block at={[0, -.23, 0]} size={[10.7, .44, 7.6]} color="#101010" />
    <Block at={[0, -.442, 0]} size={[10.82, .088, 7.72]} color="#373c3a" />
    <gridHelper position={[0, -.005, 0]} scale={[1, 1, .7]} args={[10.6, 14, "#333b38", "#232827"]} />
    <Block at={[0, .32, -3.69]} size={[10.66, .65, .14]} color="#38413e" />
    <Block at={[-5.27, .32, -.7]} size={[.14, .65, 6]} color="#343d39" />
    <Block at={[0, .64, -3.595]} size={[10.46, .035, .025]} color="#788c81" shadows={false} />
    <Block at={[0, .047, .07]} size={[.07, .035, 5.5]} color="#64776c" shadows={false} />
    <Block at={[4.75, .8, -3.13]} size={[.69, 1.6, .68]} color="#424a47" />
    {[.47, .81, 1.15].map((y) => <Block key={y} at={[4.75, y, -2.78]} size={[.42, .04, .025]} color="#809488" shadows={false} />)}
    <group position={[-4.55, 0, 2.92]}>
      <mesh position={[0, .23, 0]} castShadow><cylinderGeometry args={[.29, .22, .46, 8]} /><meshStandardMaterial color="#717a70" /></mesh>
      {[-.21, 0, .19].map((x, index) => <mesh key={x} position={[x, .64 + index % 2 * .21, 0]} rotation={[.25, .1, x]} castShadow>
        <coneGeometry args={[.23, .67, 5]} /><meshStandardMaterial color={index % 2 ? "#6c8465" : "#566c54"} />
      </mesh>)}
    </group>
  </group>;
}

function CameraRig({ reduce }: { reduce: boolean }) {
  const size = useThree((state) => state.size);
  const zoom = Math.min(size.width / 13.5, size.height / 8.15);

  return <>
    <OrthographicCamera makeDefault position={[10.4, 10.6, 15.5]} near={.1} far={70} zoom={zoom} />
    <OrbitControls makeDefault target={[0, .38, 0]} enablePan={false} enableDamping={!reduce}
    minZoom={zoom * .82} maxZoom={zoom * 1.19} minPolarAngle={.69} maxPolarAngle={1.01}
    minAzimuthAngle={.32} maxAzimuthAngle={.86} rotateSpeed={.58} zoomSpeed={.6} />
  </>;;
}

function SceneFallback() {
  return <div className="office-scene-fallback"><Aperture /><p>Abre un puesto desde los botones de abajo.</p></div>;
}

class SceneBoundary extends Component<{ children: ReactNode }, { unavailable: boolean }> {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() { return this.state.unavailable ? <SceneFallback /> : this.props.children; }
}

export default function OfficeScene3D({ agents, openAgent }: SceneProps) {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const setting = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(setting.matches);
    update();
    setting.addEventListener("change", update);
    return () => setting.removeEventListener("change", update);
  }, []);

  return <div className="office-scene">
    <div className="office-scene-stage">
      <div className="office-scene-caption"><Aperture /> Arrastra para girar <span>·</span> Desplaza o pellizca para acercar</div>
      <SceneBoundary>
        <Canvas shadows="percentage"
          dpr={[1, 1.65]} frameloop={!reduce && ids.some((id) => agents[id].busy) ? "always" : "demand"}
          gl={{ antialias: true, alpha: true }} fallback={<SceneFallback />}>
          <ambientLight intensity={1.1} />
          <hemisphereLight args={["#e3eee7", "#4e554f", .75]} />
          <directionalLight position={[-5.5, 9, 5]} intensity={2.05} castShadow shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-.0003} shadow-normalBias={.02} />
          <Room />
          {ids.map((id) => <Station key={id} id={id} status={agents[id]} openAgent={openAgent} reduce={reduce} />)}
          <CameraRig reduce={reduce} />
        </Canvas>
      </SceneBoundary>
    </div>
    <div className="office-scene-directory" aria-label="Puestos de los agentes">
      {ids.map((id) => {
        const Icon = stations[id].icon;
        const status = agents[id];
        return <button type="button" key={id} className={status.busy ? "office-agent working" : "office-agent"} onClick={() => openAgent(id)}
          aria-label={"Abrir agente " + roster[id].name} title={status.task || roster[id].role}>
          <Icon /><span><strong>{roster[id].name}</strong><small>{status.busy ? roster[id].active : "En espera"} · {status.count} {status.count === 1 ? "tarea" : "tareas"}</small></span><ArrowUpRight />
        </button>;
      })}
    </div>
  </div>;
}
