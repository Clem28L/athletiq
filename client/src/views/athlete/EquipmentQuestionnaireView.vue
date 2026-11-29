<script setup>
import { computed, nextTick, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import AnswerChoice from "@/components/answers/AnswerChoice.vue";
import AnswerSlider from "@/components/answers/AnswerSlider.vue";
import { isAuthenticated } from "@/stores/auth";
import { createAnswer, isAnswerComplete } from "@/utils/QuizAnswers";
import { equipmentRequest } from "@/utils/equipmentApi";

import "@/assets/athlete-quizzes.css";
import "@/assets/quiz-answers.css";

const route = useRoute();
const router = useRouter();
const questionnaire = ref(null);
const answers = ref({});
const questionIndex = ref(0);
const questionTitle = ref(null);
const loading = ref(true);
const submitting = ref(false);
const submitError = ref("");
const loadError = ref("");
let loadId = 0;

// Question to display
const currentQuestion = computed(() => {
  if (!questionnaire.value) {
    return null;
  }

  return questionnaire.value.questions[questionIndex.value];
});

// Check that the question has an answer
const canContinue = computed(() => {
  const question = currentQuestion.value;
  if (!question) {
    return false;
  }

  return isAnswerComplete(question, answers.value[question.id_question]);
});

// Load the questionnaire and prepare the answers
async function loadQuestionnaire() {
  const requestId = ++loadId;
  loading.value = true;
  submitting.value = false;
  submitError.value = "";
  loadError.value = "";
  questionnaire.value = null;
  questionIndex.value = 0;
  answers.value = {};

  try {
    const category = encodeURIComponent(route.params.category);
    const path = "/categories/" + category + "/questionnaire";
    const data = await equipmentRequest(path, "GET");

    // Ignore a response from an older request
    if (requestId !== loadId || !data) {
      return;
    }

    for (const question of data.questions) {
      answers.value[question.id_question] = createAnswer(question);
    }

    questionnaire.value = data;
  } catch (err) {
    // Keep the error visible so the athlete can retry or return to Equipment.
    if (requestId === loadId) {
      loadError.value = err.message || "Unable to load this questionnaire. Please try again.";
    }
  } finally {
    if (requestId === loadId) {
      loading.value = false;
    }
  }
}

// Change the question and keep the answers
async function moveQuestion(step) {
  questionIndex.value += step;
  await nextTick();

  if (questionTitle.value) {
    questionTitle.value.focus();
  }
}

// Send the answers when the athlete finishes
async function submitQuestionnaire() {
  if (submitting.value || !canContinue.value) {
    return;
  }

  const requestId = loadId;
  submitting.value = true;
  submitError.value = "";

  try {
    const category = encodeURIComponent(route.params.category);
    const path = "/categories/" + category + "/submissions";
    const body = JSON.stringify({
      version: questionnaire.value.version,
      answers: answers.value,
    });

    const result = await equipmentRequest(path, "POST", body);
    if (result && requestId === loadId) {
      await router.replace({
        name: "equipment-recommendations",
        params: { id: result.id_submission },
      });
    }
  } catch (err) {
    if (requestId !== loadId) {
      return;
    }

    submitError.value = err.message || "Unable to save your answers. Please try again.";
    if (err.status === 409) {
      submitError.value = "The questionnaire changed. Reopen it from Equipment.";
    }
  } finally {
    if (requestId === loadId) {
      submitting.value = false;
    }
  }
}

// Reload when the category in the URL changes
watch(() => route.params.category, loadQuestionnaire, { immediate: true });

// Return to login after logout
watch(isAuthenticated, (authenticated) => {
  if (!authenticated) {
    router.replace("/login");
  }
});
</script>

<template>
  <div class="athlete-quizzes-page equipment-questionnaire">
    <div class="quiz-player">
      <RouterLink to="/equipment" class="quiz-back-button">
        Back to equipment
      </RouterLink>

      <p v-if="loading" class="athlete-state" role="status">Loading…</p>

      <div v-else-if="loadError" class="athlete-state athlete-error" role="alert">
        <p>{{ loadError }}</p>
        <button type="button" class="refresh-button" @click="loadQuestionnaire">Try again</button>
      </div>

      <template v-else-if="currentQuestion">
        <header class="athlete-page-header">
          <h1>{{ questionnaire.title }}</h1>
        </header>

        <div class="quiz-question-card">
          <div class="quiz-question-header">
            <p class="quiz-progress">
              Question {{ questionIndex + 1 }} of {{ questionnaire.questions.length }}
            </p>
          </div>

          <h2 id="equipment-question-title" ref="questionTitle" tabindex="-1">
            {{ currentQuestion.text }}
          </h2>

          <fieldset
            :key="currentQuestion.id_question"
            :disabled="submitting"
            class="quiz-answer-area"
            aria-labelledby="equipment-question-title"
          >
            <AnswerSlider
              v-if="currentQuestion.type_answer === 'slider'"
              v-model="answers[currentQuestion.id_question]"
              :question="currentQuestion"
            />
            <AnswerChoice
              v-else
              v-model="answers[currentQuestion.id_question]"
              :question="currentQuestion"
              :show-help="false"
            />
          </fieldset>

          <p v-if="submitError" class="athlete-error" role="alert">{{ submitError }}</p>

          <div class="quiz-player-actions">
            <button
              v-if="questionIndex > 0"
              type="button"
              class="refresh-button"
              :disabled="submitting"
              @click="moveQuestion(-1)"
            >
              Previous
            </button>
            <button
              v-if="questionIndex < questionnaire.questions.length - 1"
              type="button"
              class="start-quiz-button"
              :disabled="!canContinue"
              @click="moveQuestion(1)"
            >
              Next
            </button>
            <button
              v-else
              type="button"
              class="start-quiz-button"
              :disabled="!canContinue || submitting"
              @click="submitQuestionnaire"
            >
              Finish
            </button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.quiz-player {
  max-width: 760px;
}

.quiz-back-button {
  display: inline-block;
}

.start-quiz-button {
  margin-left: auto;
}

</style>
