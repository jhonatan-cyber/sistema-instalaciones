declare module 'react-to-print' {
    import { ReactInstance, RefObject } from 'react';

    export interface UseReactToPrintOptions {
        content?: () => ReactInstance | null;
        contentRef?: RefObject<Element | Text | null | undefined>;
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
