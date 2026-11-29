function getOption(data, answer) {
  // Get the question for this answer
  const question = data.questions[answer.questionId];

  if (!question) {
    return null;
  }

  // Find the option selected by the user
  for (const option of question.options) {
    if (option.id === answer.optionId) {
      return option;
    }
  }

  return null;
}

// Rank possible injuries using the body zone and answers
export function rankInjuries(data, zone, answers) {
  const area = data.zones[zone.id];
  const ranked = [];

  if (!area) {
    return ranked;
  }

  // Go through the injuries linked to this zone
  for (const id of area.injuries) {
    let score = 0;
    let signs = 0;

    for (const answer of answers) {
      const question = data.questions[answer.questionId];
      const option = getOption(data, answer);

      // Skip answers that give no points to this injury
      if (!option || !option.scores || !option.scores[id]) {
        continue;
      }

      // Add the points linked to this answer
      const points = option.scores[id];
      score += points;

      // Count significant symptoms
      if (!question.context && points >= 2) {
        signs += 1;
      }
    }

    // Keep only injuries with enough points and at least two significant symptoms
    if (score >= 6 && signs >= 2) {
      const candidate = { id: id, score: score };
      let position = 0;

      // Find the position to sort injuries from highest to lowest score
      while (position < ranked.length && ranked[position].score >= score) {
        position += 1;
      }

      // Insert the injury at the right position
      ranked.splice(position, 0, candidate);
    }
  }

  return ranked;
}

// Build the final result from the ranked injuries
export function getInjuryResult(data, zone, answers) {
  const ranked = rankInjuries(data, zone, answers);

  let id = "unclear";
  let alternative = null;
  let trainingAdvice = "";
  let care = "";
  const reasons = [];
  const sources = [];

  // Select the injury with the highest score
  if (ranked.length > 0) {
    id = ranked[0].id;
  }

  // Suggest a second injury when the scores are close
  if (ranked.length > 1 && ranked[0].score - ranked[1].score <= 3) {
    alternative = data.results[ranked[1].id];
  }

  // Go through the answers to get explanations and advice
  for (const answer of answers) {
    const question = data.questions[answer.questionId];
    const option = getOption(data, answer);

    if (!option) {
      continue;
    }

    if (option.reason && option.scores && option.scores[id] > 0) {
      reasons.push(option.reason);
    }
    if (option.trainingAdvice) {
      trainingAdvice = option.trainingAdvice;
    }

    if (option.care) {
      care = option.care;
    }

    if (question.context && option.reason && !reasons.includes(option.reason)) {
      reasons.push(option.reason);
    }
  }

  // Get the details of the main injury
  const details = data.results[id];
  const sourceIds = details.sources.slice();

  if (alternative) {
    for (const source of alternative.sources) {
      sourceIds.push(source);
    }
  }

  // Add the source for the training advice
  if (trainingAdvice) {
    sourceIds.push("clinic-load");
  }

  for (const sourceId of sourceIds) {
    const source = data.sources[sourceId];

    if (source && !sources.includes(source)) {
      sources.push(source);
    }
  }

  let advice = details.advice;

  if (care) {
    advice = care;
  }

  // Return all information needed to show the result
  return {
    id: id, // ID of the detected injury
    details: details, // Details about the injury
    advice: advice, // Care advice for the injury
    alternative: alternative, // Another possible injury when the scores are close
    reasons: reasons, // Reasons for the result
    sources: sources, // Medical sources used for the result
    trainingAdvice: trainingAdvice, // Advice to adjust training
    answers: answers, // Answers given by the user in the questionnaire
  };
}
