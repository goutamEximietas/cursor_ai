'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn(
      'Applications',
      'additionalInterviewRounds',
      {
        type: Sequelize.ARRAY(Sequelize.STRING),
        allowNull: true,
        defaultValue: [],
      },
    );
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn(
      'Applications',
      'additionalInterviewRounds',
    );
  },
};
