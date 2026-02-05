import { FC, ReactNode } from "react";
import clsx from "clsx";

interface Props {
  children: ReactNode;
  active?: boolean;
  onClick?(): void;
}

const ToolButton: FC<Props> = ({ children, active, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={clsx("p-2 text-gray-700 hover:bg-[#f2f2f2] rounded-lg ", active ? "bg-[#f2f2f2] rounded-lg text-gray-900" :"bg-transparent")}
    >
      {children}
    </button>
  );
};

export default ToolButton;
