'use client';

import { useState } from "react";
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { gql, useMutation } from "@apollo/client";
// import { CreatePostSchema, CreatePostInput } from "@my-monorepo/common";


export const AddPostComponent = () => {
    const [text, setText] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [loader, setLoader] = useState(false);
    const [error, setError] = useState('');

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setImage(e.target.files[0]);
        }
    };
    
    const CREATE_POST =  gql`
        mutation CreatePost ($input: CreatePostInput!) {
            createPost (input: $input) {
                id,
                content,
                imgUrl
            }
        }` 

    const [createPost, { loading }] = useMutation(CREATE_POST);

    const handleSubmit = async () => {
        if (!text && !image) return;

        setLoader(true);

        let imageUrl = '';
        try {
            if (image) {
                const storageRef = ref(storage, `posts/${Date.now()}_${image.name}`);
                const uploadTask = uploadBytesResumable(storageRef, image);
    
                await new Promise<void>((resolve, reject) => {
                    uploadTask.on(
                        "state_changed",
                        (snapshot) => {},
                        (error) => {
                            console.log('Image Upload failed', error);
                            reject(error);
                        },
                        async () => {
                            try {
                                imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
                                resolve();
                            } catch(err) {
                                console.error('Failed to download imageUrl ', err);
                                reject(err);
                            }
                        }
                    )
                })
            }
    
            await createPost({
                variables: {
                    input: {
                        content: text,
                        imgUrl: imageUrl
                    }
                }
            })
    
            setText('');
            setImage(null);
        } catch(err: any) {
            setError(err.message || 'Failed to add new post...Try Again!');
        } finally {
            setLoader(false);
        }
        
    }

    return <div className="">
        <div className="border border-md rounded-md w-full max-w-lg p-4 flex flex-col gap-4">
            <Textarea 
                placeholder="What's on your mind?"
                value={text}
                onChange={e => setText(e.target.value)}
            />
            <Input 
                type="file"
                accept="image/*"
                onChange={handleImageChange}
            />
            <Button onClick={handleSubmit} disabled={loader}>
                {loader ? 'Posting...' : 'Post'}
            </Button>
            {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
    </div>
}