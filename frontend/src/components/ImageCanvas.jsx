import React, { useEffect, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Text } from 'react-konva';
import { useApp } from '../context/AppContext';

function useImageFromBase64(base64) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (!base64) { setImage(null); return; }
    const img = new window.Image();
    img.src = base64.startsWith('data:') ? base64 : `data:image/png;base64,${base64}`;
    img.onload = () => setImage(img);
  }, [base64]);
  return image;
}

export default function ImageCanvas({ containerWidth, containerHeight, showContours = true }) {
  const {
    uploadedImage,
    imageWidth,
    imageHeight,
    detectedParticles,
    selectedParticleId,
    setSelectedParticleId,
  } = useApp();

  const bgImage = useImageFromBase64(uploadedImage);

  if (!containerWidth || !containerHeight) return null;

  const scaleX = containerWidth / (imageWidth || containerWidth);
  const scaleY = containerHeight / (imageHeight || containerHeight);
  const scale = Math.min(scaleX, scaleY, 1);

  const displayW = (imageWidth || containerWidth) * scale;
  const displayH = (imageHeight || containerHeight) * scale;
  const offsetX = (containerWidth - displayW) / 2;
  const offsetY = (containerHeight - displayH) / 2;

  const handleParticleClick = (id) => {
    setSelectedParticleId(prev => prev === id ? null : id);
  };

  return (
    <Stage width={containerWidth} height={containerHeight}>
      <Layer>
        {bgImage && (
          <KonvaImage
            image={bgImage}
            x={offsetX}
            y={offsetY}
            width={displayW}
            height={displayH}
          />
        )}

        {showContours && detectedParticles.map(particle => {
          const isSelected = particle.id === selectedParticleId;
          const pts = particle.contour_points.flatMap(([x, y]) => [
            offsetX + x * scale,
            offsetY + y * scale,
          ]);

          const cx = offsetX + particle.centroid[0] * scale;
          const cy = offsetY + particle.centroid[1] * scale;

          return (
            <React.Fragment key={particle.id}>
              <Line
                points={pts}
                closed
                stroke={isSelected ? '#facc15' : '#06b6d4'}
                strokeWidth={isSelected ? 2 : 1.5}
                fill={isSelected ? 'rgba(250,204,21,0.15)' : 'rgba(6,182,212,0.08)'}
                onClick={() => handleParticleClick(particle.id)}
                onTap={() => handleParticleClick(particle.id)}
                hitStrokeWidth={8}
                style={{ cursor: 'pointer' }}
              />
              <Text
                x={cx - 10}
                y={cy - 6}
                text={`${particle.id}`}
                fontSize={10}
                fill={isSelected ? '#facc15' : '#06b6d4'}
                listening={false}
              />
            </React.Fragment>
          );
        })}
      </Layer>
    </Stage>
  );
}
