import React from 'react';

export default function LoadingScreen() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-whatsapp-dark">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-primary-500 flex items-center justify-center">
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.05-.67.175-.168.221-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334-.145.047-.31.07-.471-.048-.168-.168-.639-.925-.784-1.085-.145-.16-.31-.233-.506-.1-.296.149-1.26.61-2.393.726-.927.124-1.878-.052-2.82-.334-.145-.047-.31-.07-.471.048-.168.168-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334z"/>
              <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/>
            </svg>
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-500 rounded-full animate-pulse" />
        </div>
        <div className="text-white text-xl font-semibold tracking-wide">Talk2Me</div>
        <div className="flex gap-1.5">
          <div className="typing-dot bg-primary-500" />
          <div className="typing-dot bg-primary-500" />
          <div className="typing-dot bg-primary-500" />
        </div>
      </div>
    </div>
  );
}
