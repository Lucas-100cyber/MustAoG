import React from 'react';
import Card from './Card';
import { TriangleAlert } from 'lucide-react';
import Button from './Button';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }; // Update state to show fallback UI
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught an error", error, info);
  }

  render() {
    if (this.state.hasError) {
        
      return (
        <div className='flex flex-col items-center justify-center bg-gray-200'>
       <div 
       className='bg-red-100 gap-2 mt-40 mb-40 p-4 border border-red-600 mx-auto flex flex-col h-80 w-100 text-gray-600 flex items-center justify-center rounded-2xl text-2xl'
       
       >
        <TriangleAlert size={30}/>
        Oops! Something went wrong
        <Button className='mx-auto mt-4'
        onClick={()=>location.href=''}
        >back to home</Button>
        </div>
        </div>
      )
    }
    return this.props.children;
  }
}

export default ErrorBoundary

// Usage in your main/app file:
// <ErrorBoundary><Home /></ErrorBoundary>