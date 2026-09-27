import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { DoorWindowDesign } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';

/**
 * Exports Three.js scene / modelGroup to Unity-ready glTF / glB format
 * with materials, hierarchy, and mesh data fully preserved.
 */
export function exportToUnityGLTF(
  object: THREE.Object3D,
  design: DoorWindowDesign,
  binary: boolean = true
): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    
    // Configure export options for maximum Unity compatibility
    const options = {
      binary: binary, // .glb if true, .gltf if false
      trs: true,      // preserve position, rotation, scale
      onlyVisible: true,
      truncateDrawRange: true,
      embedImages: true,
      animations: [],
    };

    exporter.parse(
      object,
      (gltf) => {
        try {
          let outputData: BlobPart;
          let filename = `${design.nameAr || 'DoorWindow'}_UnityPrefab.${binary ? 'glb' : 'gltf'}`;

          if (binary) {
            outputData = gltf as ArrayBuffer;
          } else {
            outputData = JSON.stringify(gltf, null, 2);
          }

          const blob = new Blob([outputData], {
            type: binary ? 'model/gltf-binary' : 'application/json',
          });

          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(link.href);

          resolve();
        } catch (err) {
          reject(err);
        }
      },
      (error) => {
        console.error('An error happened during Unity GLTF export:', error);
        reject(error);
      },
      options
    );
  });
}

/**
 * Exports a Unity GameObject / Prefab Metadata Descriptor (JSON)
 * detailing components, colliders, materials, cut list, and dimensions for Unity import scripts.
 */
export function exportUnityMetadataPackage(design: DoorWindowDesign): void {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  
  const unityPackage = {
    unityVersion: "2022.3+ / 2023+ / 6000+",
    generator: "AluWood Architectural CAD Unity Engine 2026",
    prefabName: `${design.name}_Prefab`,
    category: design.category,
    overallDimensionsMm: {
      width: design.overallWidthMm,
      height: design.overallHeightMm,
      depth: spec.frameDepth,
    },
    profileSystem: {
      id: spec.id,
      series: spec.series,
      material: spec.material,
      weightPerMeterKg: spec.weightPerMeterKg,
    },
    componentsHierarchy: [
      {
        gameObjectName: "OuterFrame_Root",
        type: "Frame",
        collider: "BoxCollider",
        cutAngles: "45° Miter Crimp",
        subObjects: [
          { name: "Frame_Top", lengthMm: design.overallWidthMm },
          { name: "Frame_Bottom", lengthMm: design.overallWidthMm },
          { name: "Frame_Left", lengthMm: design.overallHeightMm },
          { name: "Frame_Right", lengthMm: design.overallHeightMm },
        ]
      },
      {
        gameObjectName: "Mullions_Group",
        type: "MullionTransom",
        count: design.mullions.length,
        items: design.mullions.map((m, idx) => ({
          name: `Mullion_${idx + 1}_${m.orientation}`,
          orientation: m.orientation,
          positionMm: m.positionMm,
          thicknessMm: m.thicknessMm,
          cutAngles: "90° Mechanical Joint",
        }))
      },
      {
        gameObjectName: "Sashes_Group",
        type: "SashOpening",
        count: design.sashes.length,
        items: design.sashes.map((s, idx) => ({
          name: `Sash_${idx + 1}_${s.type}`,
          type: s.type,
          glassType: s.glassType,
          xRatio: s.xRatio,
          yRatio: s.yRatio,
          widthRatio: s.widthRatio,
          heightRatio: s.heightRatio,
          approxWidthMm: Math.round((design.overallWidthMm - 2 * spec.frameWidth) * s.widthRatio),
          approxHeightMm: Math.round((design.overallHeightMm - 2 * spec.frameWidth) * s.heightRatio),
          interactiveHinge: s.type.includes('hinged') || s.type.includes('awning') || s.type.includes('french'),
        }))
      },
      {
        gameObjectName: "Hardware_Group",
        type: "Hardware",
        items: design.hardware.map(h => ({
          name: h.nameAr,
          category: h.category,
          quantity: h.quantity,
          unit: h.unit,
        }))
      }
    ],
    physics: {
      densityKgM3: spec.material === 'aluminum' ? 2700 : 700,
      hasRigidbodies: true,
      hingeJointsConfigured: true,
    }
  };

  const jsonStr = JSON.stringify(unityPackage, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${design.name}_Unity_Prefab_Config.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
