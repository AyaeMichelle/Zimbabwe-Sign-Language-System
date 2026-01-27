import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="font-sans text-gray-900 bg-gray-900">

      {/* Hero Section */}
      <section className="relative text-white py-24 px-4 md:px-20 flex flex-col md:flex-row items-center justify-between bg-gradient-to-r from-[#085078] to-[#85d8ce] overflow-hidden">
        
        {/* Hero content */}
        <div className="relative md:w-1/2 mb-10 md:mb-0">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 bg-primary-gradient bg-clip-text text-transparent animate-slideIn">
            Enhance Communication with Zimbabwe Sign Language
          </h1>

          <p className="text-lg mb-6">
            Learn, practice, and communicate using ZimSign gestures. Our system detects 
            and translates Zimbabwean Sign Language in real-time, helping students, teachers, 
            and the community interact effortlessly.
          </p>

          <Link to="/detect">
            <button className="text-black px-6 py-3 rounded-lg font-semibold bg-primary hover:scale-105 transition transform duration-300 shadow-lg">
              Start Detection
            </button>
          </Link>
        </div>

        <div className="relative md:w-1/2">
          <img 
            src="/Signlang.jpg" 
            alt="Sign Language Gesture" 
            className="rounded-lg shadow-2xl transform hover:scale-105 transition duration-500"
          />
        </div>

        {/* Floating shapes for tech vibe */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full animate-pulse"></div>
      </section>


      {/* Features Section */}
      <section className="py-20 px-4 md:px-20">
        <h2 className="text-4xl font-bold text-center mb-12 bg-primary-gradient bg-clip-text text-transparent">
          Features
        </h2>

        <div className="grid md:grid-cols-4 gap-8 text-center">

          {[
            {
              img: "/Gesture.png",
              title: "Real-time Gesture Detection",
              desc: "Translate gestures into text instantly using your camera."
            },
            {
              img: "/dataset.png",
              title: "Zimbabwean Signs Database",
              desc: "Access a collection of locally relevant sign language gestures."
            },
            {
              img: "/learning.png",
              title: "Beginner-Friendly Learning",
              desc: "Learn sign language step-by-step with visual guides."
            },
            {
              img: "/Everyone.png",
              title: "Accessible for Everyone",
              desc: "Designed for students, teachers, and people with hearing impairments."
            }
          ].map((feature, idx) => (
            <div key={idx} className="p-6 rounded-lg shadow-lg hover:shadow-2xl transition transform hover:scale-105 duration-500 bg-gray-800/50 backdrop-blur-md">
              <img src={feature.img} alt={feature.title} className="mx-auto mb-4 transition-transform duration-500 hover:scale-110"/>
              <h3 className="font-semibold mb-2 bg-primary-gradient bg-clip-text text-transparent">{feature.title}</h3>
              <p className="text-white">{feature.desc}</p>
            </div>
          ))}

        </div>
      </section>


      {/* About Section */}
      <section className="py-20 px-4 md:px-20 flex flex-col md:flex-row items-center bg-gray-800 rounded-lg shadow-lg">
        
        <div className="md:w-1/2 mb-10 md:mb-0">
          <img src="/aboutGif.gif" alt="About ZimSign" className="rounded-lg shadow-2xl transform hover:scale-105 transition duration-500" />
        </div>

        <div className="md:w-1/2 md:pl-12">
          <h2 className="text-3xl font-bold mb-4 bg-primary-gradient bg-clip-text text-transparent animate-slideIn">
            About the Project
          </h2>

          <p className="text-lg text-white">
            This system helps improve communication for people with hearing impairments in Zimbabwe. 
            Using Machine Learning, it detects ZimSign gestures and converts them into text. Students, teachers, 
            and parents can learn, practice, and track gestures effectively.
          </p>

          <Link to="/detect">
            <button className="mt-6 bg-primary text-black px-6 py-3 rounded-lg font-semibold hover:scale-105 transition transform duration-300 shadow-lg">
              Try Detection Now
            </button>
          </Link>
        </div>

      </section>


      {/* How It Works */}
      <section className="py-20 px-4 md:px-20">
        <h2 className="text-3xl font-bold text-center mb-12 bg-primary-gradient bg-clip-text text-transparent animate-slideIn">
          How It Works
        </h2>

        <div className="relative grid md:grid-cols-3 gap-8 text-center">

          {[
            {
              step: "1",
              title: "Turn on Your Camera",
              desc: "Allow access to your device camera to start gesture detection."
            },
            {
              step: "2",
              title: "Perform Signs",
              desc: "Show Zimbabwe Sign Language gestures in front of the camera."
            },
            {
              step: "3",
              title: "See Instant Translation",
              desc: "The system detects gestures and converts them into text in real-time."
            }
          ].map((item, idx) => (
            <div key={idx} className="p-6 rounded-lg shadow-lg hover:shadow-2xl transition transform hover:scale-105 duration-500 bg-gray-800/50 backdrop-blur-md relative">
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 w-12 h-12 bg-primary-gradient rounded-full flex items-center justify-center font-bold text-black shadow-lg">
                {item.step}
              </div>
              <h3 className="font-semibold mb-2 text-white">{item.title}</h3>
              <p className="text-white">{item.desc}</p>
            </div>
          ))}

        </div>
      </section>

      {/* Sticky Detection Button */}
      <Link to="/detect">
        <button className="fixed bottom-6 right-6 bg-primary-gradient text-black px-5 py-3 rounded-full shadow-lg hover:scale-105 transition transform duration-300 z-50">
          Start Detection
        </button>
      </Link>

      {/* Slide-in Animation */}
      <style>
        {`
          @keyframes slideIn {
            0% { opacity: 0; transform: translateY(20px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          .animate-slideIn {
            animation: slideIn 1s ease forwards;
          }
        `}
      </style>
    </div>
  );
}
