"use client";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { fetchKnowledgeStructure } from "../apiCalls";
import { KnowledgeItem } from "../types";
import { CardLoading } from "@/app/components/CardLoading";

const subjectColors: Record<string, string> = {
  Mathematics: "#60A5FA",
  Science: "#EAB308",
  Engineering: "#10B981",
  "Social Science": "#F43F5E",
  Humanities: "#F97316",
  "Computer Science": "#8B5CF6",
};

export default function KnowledgeStructureCard() {
  const { getToken } = useAuth();

  const { data = [], isLoading } = useQuery<KnowledgeItem[]>({
    queryKey: ["knowledgeStructure"],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error("No authentication token");
      return fetchKnowledgeStructure(token);
    },
  });

  if (isLoading) {
    return (
      <CardLoading
        variant="shimmer"
        animated={true}
        lines={6}
        className="h-[24rem]"
      />
    );
  }

  const hasData = data.some((item) => item.value > 0);

  // Map data with colors
  const chartData = hasData
    ? data
        .filter((item) => item.value > 0)
        .map((item) => ({
          ...item,
          color: subjectColors[item.name] || "#9CA3AF", // Default gray if subject not found
        }))
    : [{ name: "No Data", value: 1, color: "#E5E7EB" }];

  return (
    <div className="background 2xl:p-6 ">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">
        Knowledge structure
      </h3>

      <div className="flex flex-col  xl:flex-row items-center justify-evenly space-y-6">
        {/* Pie Chart - Made bigger and centered */}
        <div className="w-64 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={0}
                outerRadius={110}
                paddingAngle={hasData ? 2 : 0}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              {hasData && (
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "none",
                    borderRadius: "10px",
                    padding: "4px 10px",
                  }}
                  itemStyle={{
                    color: "#374151",
                    fontSize: "14px",
                  }}
                  formatter={(value: number, name: string) => [
                    `${value}%`,
                    name,
                  ]}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend  */}
        <div className="w-full lg:w-auto lg:max-w-sm space-y-3">
          {data.map((item, index) => (
            <div
              key={index}
              className="flex items-center justify-around  gap-10"
            >
              <div className="flex items-center space-x-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor:
                      subjectColors[item.name] || "#9CA3AF",
                  }}
                ></div>
                <span className="text-sm text-gray-600 min-w-32">
                  {item.name}
                </span>
              </div>
              <span className="text-sm font-bold text-gray-800">
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}