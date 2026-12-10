declare module 'react-to-print' {
    import { ReactInstance } from 'react';

    export interface UseReactToPrintOptions {
        content: () => ReactInstance | null;
        documentTitle?: string;
        onBeforeGetContent?: () => void | Promise<void>;
        onBeforePrint?: () => void | Promise<void>;
        onAfterPrint?: () => void;
        onPrintError?: (errorLocation: 'onBeforeGetContent' | 'onBeforePrint' | 'print', error: Error) => void;
        removeAfterPrint?: boolean;
        print?: (target: HTMLIFrameElement) => Promise<void>;
        bodyClass?: string;
        copyStyles?: boolean;
        pageStyle?: string | (() => string);
        suppressErrors?: boolean;
    }

    export function useReactToPrint(options: UseReactToPrintOptions): () => void;
}
