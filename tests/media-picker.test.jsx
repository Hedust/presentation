import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import MediaPicker from '../src/components/MediaPicker';

test('local picker filters by slide type and keeps an encoded permanent path', async () => {
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>[
        {name:'képek/A #1.png',type:'image',url:'/media/k%C3%A9pek/A%20%231.png'},
        {name:'clip.mp4',type:'video',url:'/media/clip.mp4'},
    ]}));
    const onChange=vi.fn();
    render(<MediaPicker type="image" value="" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button',{name:'Choose local file'}));
    await screen.findByRole('option',{name:'képek/A #1.png'});
    expect(screen.queryByRole('option',{name:'clip.mp4'})).toBeNull();
    fireEvent.change(screen.getByRole('combobox',{name:'Files in media'}),{target:{value:'/media/k%C3%A9pek/A%20%231.png'}});
    expect(onChange).toHaveBeenCalledWith('/media/k%C3%A9pek/A%20%231.png');
});
test('failed catalog loading is reported and can be retried', async () => {
    vi.stubGlobal('fetch',vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ok:true,json:async()=>[]}));
    render(<MediaPicker type="video" value="" onChange={()=>{}} />);
    fireEvent.click(screen.getByRole('button',{name:'Choose local file'}));
    expect((await screen.findByRole('alert')).textContent).toContain('could not');
    fireEvent.click(screen.getByRole('button',{name:'Refresh files'}));
    await screen.findByText(/No videos found/);
});
