// Small "Private" pill shown on prompts only their creator can see.
const PrivateBadge = () => (
    <span
        title="Only you can see this prompt"
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-200 bg-gray-100/80 px-2 py-0.5 text-xs font-medium text-gray-600"
    >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        Private
    </span>
);

export default PrivateBadge
