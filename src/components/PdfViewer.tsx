import React, {useState} from 'react';
import {usePDFPages} from "./hook.ts";


const PDFViewer: React.FC = () => {
    const {
        pages,
        loading,
        error,
        loadingProgress,
        completedPDFs,
        totalPDFs,
        refetch
    } = usePDFPages('https://large-pdf.s3.us-east-1.amazonaws.com');

    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    if (error) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="text-center">
                    <p className="text-red-500 text-lg mb-4">Error: {error}</p>
                    <button
                        onClick={refetch}
                        className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const handleImageClick = (imageUrl: string) => {
        setSelectedImage(imageUrl);
    };

    const closeModal = () => {
        setSelectedImage(null);
    };

    const loadedPagesCount = pages.filter(p => p !== null).length;

    return (
        <div className="container mx-auto p-4">
            {/* Header with progress info */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold mb-2">
                    PDF Pages ({loadedPagesCount} pages loaded)
                </h1>

                {loading && (
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-gray-600">
                                Processing PDFs: {completedPDFs}/{totalPDFs}
                            </span>
                            <span className="text-sm text-gray-600">
                                {Math.round(loadingProgress)}% complete
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                style={{width: `${loadingProgress}%`}}
                            ></div>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pages.map((page, index) => (
                    <div key={index} className="border rounded-lg shadow-lg overflow-hidden bg-white">
                        {page ? (
                            <div className="p-4">
                                <div className="mb-3">
                                    <span className="text-sm font-medium text-gray-700">
                                        Page {page.pageNumber + 1}
                                    </span>
                                    <span className="text-xs text-gray-400 block">
                                        {page.filename}
                                    </span>
                                </div>
                                <div
                                    className="cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => handleImageClick(page.imageUrl)}
                                >
                                    <img
                                        src={page.imageUrl}
                                        alt={`Page ${page.pageNumber + 1}`}
                                        className="w-full h-auto border rounded shadow-sm hover:shadow-md transition-shadow"
                                        style={{maxHeight: '400px', objectFit: 'contain'}}
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 flex justify-center items-center h-64">
                                <div className="text-center">
                                    <div className="animate-pulse bg-gray-200 h-48 w-full rounded mb-2"></div>
                                    <span className="text-gray-400">Loading page {index + 1}...</span>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Modal for full-size image view */}
            {selectedImage && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
                    onClick={closeModal}
                >
                    <div className="relative max-w-full max-h-full">
                        <button
                            onClick={closeModal}
                            className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75 z-10"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                      d="M6 18L18 6M6 6l12 12"/>
                            </svg>
                        </button>
                        <img
                            src={selectedImage}
                            alt="Full size view"
                            className="max-w-full max-h-full object-contain"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PDFViewer;
