
import {useState, useEffect, useCallback} from 'react';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
).toString();

interface PDFPage {
    pageNumber: number;
    imageUrl: string;
    filename: string;
}

interface SplitPDF {
    filename: string;
    range: [number, number];
}

export const SPLIT_PDF: SplitPDF[] = [
    {filename: 'large_split-0-9.pdf', range: [0, 9]},
    {filename: 'large_split-10-19.pdf', range: [10, 19]},
    {filename: 'large_split-20-29.pdf', range: [20, 29]},
    {filename: 'large_split-30-39.pdf', range: [30, 39]},
    {filename: 'large_split-40-49.pdf', range: [40, 49]},
    {filename: 'large_split-50-59.pdf', range: [50, 59]},
    {filename: 'large_split-60-69.pdf', range: [60, 69]},
    {filename: 'large_split-70-79.pdf', range: [70, 79]},
    {filename: 'large_split-80-89.pdf', range: [80, 89]},
    {filename: 'large_split-90-99.pdf', range: [90, 99]},
    {filename: 'large_split-100-109.pdf', range: [100, 109]},
    {filename: 'large_split-110-119.pdf', range: [110, 119]},
    {filename: 'large_split-120-129.pdf', range: [120, 129]},
    {filename: 'large_split-130-139.pdf', range: [130, 139]},
    {filename: 'large_split-140-149.pdf', range: [140, 149]},
    {filename: 'large_split-150-159.pdf', range: [150, 159]},
    {filename: 'large_split-160-169.pdf', range: [160, 169]},
    {filename: 'large_split-170-179.pdf', range: [170, 179]},
    {filename: 'large_split-180-189.pdf', range: [180, 189]},
    {filename: 'large_split-190-199.pdf', range: [190, 199]},
    {filename: 'large_split-200-209.pdf', range: [200, 209]},
    {filename: 'large_split-210-219.pdf', range: [210, 219]},
    {filename: 'large_split-220-227.pdf', range: [220, 227]},
];

export const usePDFPages = (baseUrl: string) => {
    const [pages, setPages] = useState<(PDFPage | null)[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [completedPDFs, setCompletedPDFs] = useState(0);

    const convertPageToImage = async (page: any, scale: number = 1.5): Promise<string> => {
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
            canvasContext: context,
            viewport: viewport
        }).promise;

        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                if (blob) {
                    const imageUrl = URL.createObjectURL(blob);
                    resolve(imageUrl);
                }
            }, 'image/png', 0.8);
        });
    };

    const updatePage = useCallback((pageData: PDFPage & { index: number }) => {
        setPages(prevPages => {
            const newPages = [...prevPages];
            newPages[pageData.index] = {
                pageNumber: pageData.pageNumber,
                imageUrl: pageData.imageUrl,
                filename: pageData.filename
            };
            return newPages;
        });
    }, []);

    const updateProgress = useCallback(() => {
        setCompletedPDFs(prev => {
            const newCompleted = prev + 1;
            setLoadingProgress((newCompleted / SPLIT_PDF.length) * 100);

            // Set loading to false when all PDFs are processed
            if (newCompleted === SPLIT_PDF.length) {
                setLoading(false);
            }

            return newCompleted;
        });
    }, []);

    const processSinglePDF = async (pdfInfo: SplitPDF) => {
        try {
            const response = await fetch(`${baseUrl}/${pdfInfo.filename}`);
            if (!response.ok) throw new Error(`Failed to fetch ${pdfInfo.filename}`);

            const arrayBuffer = await response.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

            // Process pages one by one and update immediately
            for (let i = 1; i <= pdf.numPages; i++) {
                try {
                    const page = await pdf.getPage(i);
                    const imageUrl = await convertPageToImage(page);

                    const pageIndex = pdfInfo.range[0] + (i - 1);

                    // Update this specific page immediately
                    updatePage({
                        pageNumber: pageIndex,
                        imageUrl,
                        filename: pdfInfo.filename,
                        index: pageIndex
                    });

                } catch (pageErr) {
                    console.error(`Error processing page ${i} of ${pdfInfo.filename}:`, pageErr);
                }
            }

            // Mark this PDF as completed
            updateProgress();

        } catch (err) {
            console.error(`Error processing ${pdfInfo.filename}:`, err);
            // Still mark as completed even if failed, so progress continues
            updateProgress();
        }
    };

    const fetchPDFPages = async () => {
        try {
            setLoading(true);
            setError(null);
            setLoadingProgress(0);
            setCompletedPDFs(0);

            // Calculate total pages and initialize array
            const totalPages = Math.max(...SPLIT_PDF.map(pdf => pdf.range[1])) + 1;
            const pagesArray: (PDFPage | null)[] = new Array(totalPages).fill(null);
            setPages(pagesArray);

            // Start processing all PDFs in parallel, but don't wait for all
            SPLIT_PDF.forEach(pdfInfo => {
                processSinglePDF(pdfInfo); // Don't await here - let them run in parallel
            });

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPDFPages();

        // Cleanup function to revoke object URLs
        return () => {
            pages.forEach(page => {
                if (page?.imageUrl) {
                    URL.revokeObjectURL(page.imageUrl);
                }
            });
        };
    }, [baseUrl]);

    return {
        pages,
        loading,
        error,
        loadingProgress,
        completedPDFs,
        totalPDFs: SPLIT_PDF.length,
        refetch: fetchPDFPages
    };
};