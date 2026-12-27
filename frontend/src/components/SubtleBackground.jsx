// import React from "react";
// function SubtleBackground() {
//   const stars = Array.from({ length: 60 });

//   return (
//     <>
//       <style>
//         {`
//           @keyframes twinkle {
//             0%, 100% {
//               opacity: 0.15;
//               transform: scale(0.8);
//               filter: brightness(1);
//             }

//             50% {
//               opacity: 1;
//               transform: scale(2);
//               filter: brightness(2.5);
//             }
//           }

//           @keyframes cloudMove {
//             0% {
//               transform: translateX(-200px);
//             }

//             100% {
//               transform: translateX(120vw);
//             }
//           }

//           .cloud1 {
//             animation: cloudMove 55s linear infinite;
//           }

//           .cloud2 {
//             animation: cloudMove 75s linear infinite;
//           }

//           .cloud3 {
//             animation: cloudMove 95s linear infinite;
//           }
//         `}
//       </style>

//       <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">

//         {/* Background Gradient */}
//         <div
//           className="
//             absolute inset-0
//             bg-gradient-to-br
//             from-white
//             via-blue-50
//             to-blue-100
//           "
//         />

//         {/* Glow Top Right */}
//         <div
//           className="
//             absolute
//             top-[-180px]
//             right-[-120px]
//             w-[500px]
//             h-[500px]
//             rounded-full
//             bg-blue-300/20
//             blur-3xl
//           "
//         />

//         {/* Glow Bottom Left */}
//         <div
//           className="
//             absolute
//             bottom-[-220px]
//             left-[-120px]
//             w-[450px]
//             h-[450px]
//             rounded-full
//             bg-cyan-200/20
//             blur-3xl
//           "
//         />

//         {/* Moving Cloud 1 */}
//         <div
//           className="
//             absolute
//             top-20
//             left-[-200px]
//             w-72
//             h-24
//             bg-white/40
//             blur-3xl
//             rounded-full
//             cloud1
//           "
//         />

//         {/* Moving Cloud 2 */}
//         <div
//           className="
//             absolute
//             top-52
//             left-[-250px]
//             w-96
//             h-28
//             bg-white/30
//             blur-3xl
//             rounded-full
//             cloud2
//           "
//         />

//         {/* Moving Cloud 3 */}
//         <div
//           className="
//             absolute
//             bottom-24
//             left-[-300px]
//             w-80
//             h-24
//             bg-blue-100/40
//             blur-3xl
//             rounded-full
//             cloud3
//           "
//         />

//         {/* Twinkling Stars */}
//         {stars.map((_, i) => {
//           const size = Math.random() * 4 + 2;
//           const top = Math.random() * 100;
//           const left = Math.random() * 100;
//           const delay = Math.random() * 5;
//           const duration = 2 + Math.random() * 3;

//           return (
//             <div
//               key={i}
//               className="absolute rounded-full bg-white backdrop-blur-sm"
//               style={{
//                 width: `${size}px`,
//                 height: `${size}px`,
//                 top: `${top}%`,
//                 left: `${left}%`,
//                 animation: `twinkle ${duration}s ease-in-out infinite`,
//                 animationDelay: `${delay}s`,
//                 boxShadow: `
//                   0 0 6px rgba(255,255,255,1),
//                   0 0 12px rgba(255,255,255,0.9),
//                   0 0 22px rgba(147,197,253,0.8)
//                 `,
//               }}
//             />
//           );
//         })}
//       </div>
//     </>
//   );
// }

// export default SubtleBackground;
import React from "react";

function SubtleBackground({ red = false }) {
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none z-0 bg-gradient-to-br ${red ? "from-white via-red-50 to-rose-50" : "from-slate-50 via-blue-50 to-cyan-50"}`}>

      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1400 900"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >

        {Array.from({ length: 12 }).map((_, i) => {

          const section =
            i < 4
              ? 140 + i * 35
              : i < 8
              ? 380 + (i - 4) * 35
              : 680 + (i - 8) * 35;

          const curve1 = Math.random() * 180 + 40;
          const curve2 = Math.random() * 180 - 90;
          const curve3 = Math.random() * 180 + 20;

          const opacity = 0.08 + Math.random() * 0.12;
          const duration = 16 + Math.random() * 18;
          const delay = -Math.random() * 10;

          const colors = red
            ? ["#F87171", "#EF4444", "#DC2626", "#FB7185", "#F43F5E"]
            : [
                "#22D3EE",
                "#3B82F6",
                "#6366F1",
                "#0EA5E9",
                "#06B6D4",
              ];

          const color = colors[i % colors.length];

          return (
            <path
              key={i}
              d={`
                M0 ${section}
                Q250 ${section - curve1}
                500 ${section + curve2}
                T1000 ${section + curve3}
                T1400 ${section}
              `}
              fill="none"
              stroke={color}
              strokeWidth={1.2 + Math.random() * 1.4}
              strokeOpacity={opacity}
            >
              <animate
                attributeName="d"
                dur={`${duration}s`}
                repeatCount="indefinite"
                begin={`${delay}s`}
                values={`
                  M0 ${section}
                  Q250 ${section - curve1}
                  500 ${section + curve2}
                  T1000 ${section + curve3}
                  T1400 ${section};

                  M0 ${section}
                  Q250 ${section + curve2}
                  500 ${section - curve3}
                  T1000 ${section + curve1}
                  T1400 ${section};

                  M0 ${section}
                  Q250 ${section - curve1}
                  500 ${section + curve2}
                  T1000 ${section + curve3}
                  T1400 ${section}
                `}
              />
            </path>
          );
        })}

      </svg>
    </div>
  );
}

export default SubtleBackground;