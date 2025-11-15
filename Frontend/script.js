// Theme toggle functionality
document.getElementById('theme-toggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  const icon = document.querySelector('.theme-toggle i');
  if (document.body.classList.contains('dark')) {
    icon.classList.replace('fa-moon', 'fa-sun');
  } else {
    icon.classList.replace('fa-sun', 'fa-moon');
  }
});

// Initialize theme from localStorage
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
  document.querySelector('.theme-toggle i').classList.replace('fa-moon', 'fa-sun');
}

// Word count functionality
function updateWordCount(textareaId, countId) {
  const text = document.getElementById(textareaId).value;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById(countId).textContent = wordCount;
}

document.getElementById('text1').addEventListener('input', () => updateWordCount('text1', 'count1'));
document.getElementById('text2').addEventListener('input', () => updateWordCount('text2', 'count2'));

// Form submission
document.getElementById('compareForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const text1 = document.getElementById('text1').value;
  const text2 = document.getElementById('text2').value;
  const resultDiv = document.getElementById('resultContent');

  // Clear and show loading state
  resultDiv.innerHTML = `
    <div class="loading-spinner">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Analyzing texts...</p>
    </div>
  `;

  // Validate input
  if (!text1.trim() || !text2.trim()) {
    resultDiv.innerHTML = '<p class="error-message">Please enter text in both boxes.</p>';
    return;
  }

  try {
    // Show progress bar
    const progressBar = document.getElementById('progressBar');
    const progress = document.getElementById('progress');
    progressBar.style.display = 'block';
    
    // Animate progress bar
    for (let i = 0; i <= 100; i++) {
      await new Promise(resolve => setTimeout(resolve, 20));
      progress.style.width = `${i}%`;
    }
    
    // Call backend API
    const response = await fetch('http://localhost:5000/compare', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text1, text2 }),
    });
    
    if (!response.ok) {
      throw new Error(await response.text());
    }
    
    const data = await response.json();
    
    // Determine similarity level for styling
    const similarityValue = parseFloat(data.similarity);
    let similarityClass = 'similarity-low';
    if (similarityValue > 20) similarityClass = 'similarity-medium';
    if (similarityValue > 50) similarityClass = 'similarity-high';
    
    // Display quick results
    resultDiv.innerHTML = `
      <div class="result-card">
        <div class="similarity-display">
          <div class="similarity-circle ${similarityClass}" style="--percentage: ${data.similarity}">
            <span>${Math.round(data.similarity)}%</span>
          </div>
          <h3>Similarity Score</h3>
          <p class="similarity-description">${getSimilarityDescription(similarityValue)}</p>
        </div>
        <button id="viewDetailedResults" class="submit-btn">View Detailed Comparison</button>
      </div>
    `;

    // Add event listener for detailed results
    document.getElementById('viewDetailedResults').addEventListener('click', () => {
      showDetailedResults(data);
    });

  } catch (err) {
    console.error('Error:', err);
    resultDiv.innerHTML = `
      <p class="error-message">
        <i class="fas fa-exclamation-triangle"></i>
        ${err.message || 'An error occurred during comparison'}
      </p>
    `;
  } finally {
    document.getElementById('progressBar').style.display = 'none';
    document.getElementById('progress').style.width = '0%';
  }
});

function getSimilarityDescription(percentage) {
  if (percentage < 20) return 'Minimal similarity detected';
  if (percentage < 50) return 'Moderate similarity detected';
  if (percentage < 80) return 'Significant similarity detected';
  return 'Very high similarity detected - possible plagiarism';
}

function showDetailedResults(data) {
  // Create a modal for detailed results
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      ${document.getElementById('resultsTemplate').content.cloneNode(true).children[0].innerHTML}
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Set the theme
  if (document.body.classList.contains('dark')) {
    modal.querySelector('.modal-content').classList.add('dark');
  }
  
  // Populate the data
  const similarityValue = parseFloat(data.similarity);
  let similarityClass = 'similarity-low';
  if (similarityValue > 20) similarityClass = 'similarity-medium';
  if (similarityValue > 50) similarityClass = 'similarity-high';
  
  modal.querySelector('#resultsSimilarityValue').textContent = `${Math.round(data.similarity)}%`;
  modal.querySelector('#resultsSimilarityCircle').style.setProperty('--percentage', data.similarity);
  modal.querySelector('#resultsSimilarityCircle').className = `similarity-circle ${similarityClass}`;
  
  // Highlight matching text
  highlightMatches(modal, data);
  
  // Add close button functionality
  modal.querySelector('#closeResults').addEventListener('click', () => {
    modal.remove();
  });
  
  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
}

function highlightMatches(modal, data) {
  const text1View = modal.querySelector('#text1View');
  const text2View = modal.querySelector('#text2View');
  const matchesList = modal.querySelector('#matchesList');
  
  // Initialize text views
  text1View.innerHTML = `<h3>Text 1</h3><div class="text-content">${escapeHtml(data.text1)}</div>`;
  text2View.innerHTML = `<h3>Text 2</h3><div class="text-content">${escapeHtml(data.text2)}</div>`;
  
  // Process matches
  const text1Content = text1View.querySelector('.text-content');
  const text2Content = text2View.querySelector('.text-content');
  
  let matchesHTML = '<ul>';
  
  data.matches.forEach((match, index) => {
    const color = getColorForIndex(index);
    
    // For Text 1
    if (match.positions?.text1) {
      const [start, end] = match.positions.text1;
      const text = data.text1.substring(start, end);
      const highlighted = `<span class="highlight" style="background-color: ${color}">${escapeHtml(text)}</span>`;
      text1Content.innerHTML = text1Content.innerHTML.replace(escapeHtml(text), highlighted);
    }
    
    // For Text 2
    if (match.positions?.text2) {
      const [start, end] = match.positions.text2;
      const text = data.text2.substring(start, end);
      const highlighted = `<span class="highlight" style="background-color: ${color}">${escapeHtml(text)}</span>`;
      text2Content.innerHTML = text2Content.innerHTML.replace(escapeHtml(text), highlighted);
    }
    
    // Add to matches list
    matchesHTML += `
      <li style="border-left: 4px solid ${color}">
        <div class="match-source">Source: ${match.source || 'Both'}</div>
        <div class="match-text">${escapeHtml(match.phrase || match.text)}</div>
      </li>
    `;
  });
  
  matchesHTML += '</ul>';
  matchesList.innerHTML = matchesHTML;
}

function getColorForIndex(index) {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
    '#98D8C8', '#F06292', '#7986CB', '#9575CD'
  ];
  return colors[index % colors.length];
}

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Add modal styles dynamically
const style = document.createElement('style');
style.textContent = `
  .modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0,0,0,0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
    overflow-y: auto;
  }
  
  .modal-content {
    background-color: var(--card-light);
    border-radius: var(--border-radius);
    padding: 2rem;
    max-width: 1200px;
    width: 100%;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 5px 30px rgba(0,0,0,0.3);
    animation: fadeIn 0.3s ease-out;
  }
  
  body.dark .modal-content {
    background-color: var(--card-dark);
  }
  
  .error-message {
    color: var(--danger-light);
    text-align: center;
  }
  
  body.dark .error-message {
    color: var(--danger-dark);
  }
  
  .similarity-description {
    text-align: center;
    margin-top: 0.5rem;
    font-weight: 500;
  }
`;
document.head.appendChild(style);