import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const ChartComp = ({ signDataList, quote = "Keep practicing, every sign counts!" }) => {
  if (!signDataList || signDataList.length === 0)
    return <p className="text-gray-400">No sign data available.</p>;

  // Normalize & aggregate sign data
  const aggregatedSigns = [];
  signDataList.forEach((item) => {
    const signName = item.SignDetected || item.gestureName;
    if (!signName) return;

    const existing = aggregatedSigns.find((d) => d.SignDetected === signName);
    if (existing) {
      existing.count += item.count || 1; // default to 1
    } else {
      aggregatedSigns.push({ SignDetected: signName, count: item.count || 1 });
    }
  });

  // Chart data
  const chartData = {
    labels: aggregatedSigns.map((i) => i.SignDetected),
    datasets: [
      {
        label: "Signs Detected",
        data: aggregatedSigns.map((i) => i.count),
        backgroundColor: aggregatedSigns.map(
          (_, idx) => `hsl(${(idx * 45) % 360}, 100%, 50%)`
        ), // rainbow effect
        borderColor: "white",
        borderWidth: 2,
        borderRadius: 10,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: "All Signs Detected",
        color: "white",
        font: { size: 24, weight: "bold" },
      },
      tooltip: { mode: "index", intersect: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { color: "white", font: { weight: "bold" } },
        grid: { color: "rgba(255,255,255,0.1)" },
      },
      x: {
        ticks: { color: "white", font: { weight: "bold" } },
        grid: { color: "rgba(255,255,255,0.1)" },
      },
    },
  };

  // Top 5 most practiced signs
  const topFive = aggregatedSigns
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <div className="p-6 bg-gray-800/50 backdrop-blur-md rounded-2xl shadow-2xl hover:shadow-3xl transition">
      {/* Chart */}
      <Bar key={chartData.labels.join("-")} data={chartData} options={options} />

      {/* Table & Quote */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Top Signs Table */}
        <div className="rounded-2xl border border-gray-700 p-6 bg-gray-800/40 backdrop-blur-md shadow-lg">
          <h2 className="text-xl font-bold text-center text-gradient mb-6">
            Your Most Practiced Signs
          </h2>
          <table className="w-full border-collapse text-left">
  <thead>
    <tr className="bg-gray-900 text-gray-300 border-b border-gray-600">
      <th className="border px-4 py-2">#</th>
      <th className="border px-4 py-2">Sign</th>
      <th className="border px-4 py-2">Frequency</th>
    </tr>
  </thead>
  <tbody>
    {topFive.map((data, i) => (
      <tr
        key={i}
        className={`${
          i % 2 === 0 ? "bg-gray-700/40" : "bg-gray-800/40"
        } hover:bg-primary transition`}
      >
        <td className="border px-4 py-3">{i + 1}</td>
        <td className="border px-4 py-3 font-medium">{data.SignDetected}</td>
        <td className="border px-4 py-3">{data.count} times</td>
      </tr>
    ))}
  </tbody>
</table>

        </div>

        {/* Quote */}
        <div className="flex flex-col justify-center items-center rounded-2xl border border-gray-700 p-8 bg-gray-800/40 backdrop-blur-md shadow-lg">
          <h2 className="text-xl font-bold text-gradient mb-4">Quote of the Day</h2>
          <blockquote className="relative text-lg text-white italic text-center max-w-md leading-relaxed">
            <span className="absolute -left-4 top-0 text-3xl font-bold text-white">“</span>
            {quote}
            <span className="absolute -right-4 bottom-0 text-3xl font-bold text-white">”</span>
          </blockquote>
        </div>
      </div>
    </div>
  );
};

export default ChartComp;
