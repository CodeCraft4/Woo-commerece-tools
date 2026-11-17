import type { CSSProperties } from "react";
import { Rnd } from "react-rnd";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof Rnd> & {
  controllerRotation?: number;
};

const numericStyleValue = (value: string | number | undefined) => {
  const parsed = Number.parseFloat(String(value ?? 0));
  return Number.isFinite(parsed) ? parsed : 0;
};

const RotatedSelectionRnd = ({
  controllerRotation = 0,
  resizeHandleStyles,
  size,
  style,
  ...props
}: Props) => {
  const angle = Number.isFinite(controllerRotation) ? controllerRotation : 0;
  const width = numericStyleValue(size?.width);
  const height = numericStyleValue(size?.height);
  const bottomRight = resizeHandleStyles?.bottomRight ?? {};
  const handleWidth = numericStyleValue(bottomRight.width);
  const handleHeight = numericStyleValue(bottomRight.height);
  const right = numericStyleValue(bottomRight.right);
  const bottom = numericStyleValue(bottomRight.bottom);
  const rotatedHandleStyles = {
    ...resizeHandleStyles,
    bottomRight: {
      ...bottomRight,
      transform: `rotate(${angle}deg)`,
      transformOrigin: `${-width / 2 + right + handleWidth}px ${-height / 2 + bottom + handleHeight}px`,
    },
  };

  return (
    <Rnd
      {...props}
      size={size}
      style={
        {
          ...style,
          "--admin-editor-controller-rotation": `${angle}deg`,
        } as CSSProperties
      }
      resizeHandleStyles={rotatedHandleStyles}
    />
  );
};

export default RotatedSelectionRnd;
