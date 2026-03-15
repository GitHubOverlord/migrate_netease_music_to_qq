import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';

const spinner = ora();

export const displayWelcome = () => {
  console.clear();
  console.log(chalk.cyan('================================================'));
  console.log(chalk.cyan.bold('      网易云音乐 -> QQ音乐 歌单迁移工具'));
  console.log(chalk.cyan('================================================'));
  console.log(chalk.gray('本工具将帮助您将网易云音乐的歌单迁移到 QQ 音乐。'));
  console.log(chalk.gray('迁移方向: [源] 网易云音乐 ===> [目标] QQ音乐'));
  console.log(chalk.cyan('================================================\n'));
};

export const promptUserInput = async () => {
  return inquirer.prompt([
    {
      type: 'input',
      name: 'neteaseUserId',
      message: '请输入您的[网易云音乐]用户ID (数字):',
      validate: (input) => {
        if (!input || isNaN(input)) {
          return '请输入有效的数字ID';
        }
        return true;
      }
    }
  ]);
};

export const displayProgress = (message) => {
  spinner.text = message;
  if (!spinner.isSpinning) {
    spinner.start();
  }
};

export const displaySuccess = (message) => {
  spinner.succeed(chalk.green(message));
};

export const displayError = (message) => {
  spinner.fail(chalk.red(message));
};

export const displayWarning = (message) => {
  spinner.warn(chalk.yellow(message));
};
