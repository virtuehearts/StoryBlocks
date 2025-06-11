const EditorAPI = {
  isReady() { return true; },
  async apiRequest(path, method = 'GET', data) {
    const res = await fetch('/api' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + AuthHelper.getToken()
      },
      body: data ? JSON.stringify(data) : undefined
    });
    let json = {};
    try {
      json = await res.json();
    } catch (e) {
      // ignore JSON parse errors
    }
    if (!res.ok) {
      let msg = 'API error';
      if (json && json.error === 'out of credits') {
        msg = 'You have run out of generation credits, please recharge';
      } else if (json && json.error) {
        msg = json.error;
      }
      throw new Error(msg);
    }
    return json;
  },
  getStories() { return this.apiRequest('/stories'); },
  createStory(body) { return this.apiRequest('/stories', 'POST', body); },
  getStory(id) { return this.apiRequest(`/stories/${id}`); },
  updateStory(id, body) { return this.apiRequest(`/stories/${id}`, 'PUT', body); },
  deleteStory(id) { return this.apiRequest(`/stories/${id}`, 'DELETE'); },
  getStoryBlocks(id) { return this.apiRequest(`/stories/${id}/blocks`); },
  getBlock(id) { return this.apiRequest(`/blocks/${id}`); },
  createBlock(storyId, body) { return this.apiRequest(`/stories/${storyId}/blocks`, 'POST', body); },
  updateBlock(id, body) { return this.apiRequest(`/blocks/${id}`, 'PUT', body); },
  deleteBlock(id) { return this.apiRequest(`/blocks/${id}`, 'DELETE'); },
  reorderBlock(id, dir) { return this.apiRequest(`/blocks/${id}/move`, 'POST', { direction: dir }); },
  generateBlockContent(id, body) { return this.apiRequest(`/blocks/${id}/generate`, 'POST', body); },
  addBlockChoice(id, body) { return this.apiRequest(`/blocks/${id}/choices`, 'POST', body); },
  generateChoices(id, body) { return this.apiRequest(`/blocks/${id}/choices`, 'POST', body); },
  continueFromChoice(id, body) { return this.apiRequest(`/blocks/${id}/continue`, 'POST', body); },
  clearStoryBlocks(storyId) { return this.apiRequest(`/stories/${storyId}/blocks`, 'DELETE'); }
};
