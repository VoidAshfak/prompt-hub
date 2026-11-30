"use client"

import { useCallback, useId, useState } from "react"
import { AnimatePresence, LayoutGroup } from "motion/react"
import CollectionStack from "@/components/CollectionStack"
import CollectionViewer from "@/components/CollectionViewer"

// Grid of collection stacks + the flashcard dialog for the one that is open.
// LayoutGroup scopes the layoutIds, so two grids on a page can't swap cards.
// `onTagClick(key)`: tag chips on the stacks and in the deck filter by that tag (keep it stable).
const CollectionGrid = ({ collections, onDeleted, onTagClick, preview = false }) => {
    const groupId = useId();
    const [openId, setOpenId] = useState(null);
    const open = collections.find((c) => c._id === openId) ?? null;
    const close = useCallback(() => setOpenId(null), []);

    return (
        <LayoutGroup id={groupId}>
            <div className="grid w-full gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence initial={false}>
                    {collections.map((collection, index) => (
                        <CollectionStack
                            key={collection._id}
                            index={index % 6}
                            collection={collection}
                            onOpen={setOpenId}
                            onTagClick={onTagClick}
                        />
                    ))}
                </AnimatePresence>
            </div>
            <CollectionViewer collection={open} onClose={close} onDeleted={onDeleted} onTagClick={onTagClick} preview={preview} />
        </LayoutGroup>
    );
};

export default CollectionGrid
